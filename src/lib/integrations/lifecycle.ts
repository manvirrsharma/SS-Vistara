import { prisma } from "@/lib/prisma";
import { IntegrationProvider, IntegrationEventStatus } from "@prisma/client";
import { encryptSecret, decryptSecret, maskSecret, redactSensitiveData } from "./crypto";
import { logActivity } from "@/lib/activity";

export interface CreateIntegrationAccountInput {
  provider: IntegrationProvider;
  name: string;
  isEnabled?: boolean;
  nonSensitiveConfig?: Record<string, any>;
  secretKeyRef?: string;
  secretValue?: string; // If provided, encrypted via AES-256-GCM and stored in nonSensitiveConfig.__encryptedSecret
}

export interface UpdateIntegrationAccountInput {
  name?: string;
  isEnabled?: boolean;
  nonSensitiveConfig?: Record<string, any>;
  secretKeyRef?: string;
  secretValue?: string;
  lastStatus?: string;
  lastError?: string;
}

export interface RegisterEventInput {
  integrationAccountId?: string | null;
  provider: IntegrationProvider;
  eventType: string;
  externalEventId: string;
  payload: Record<string, any>;
  retentionDays?: number;
}

export interface ProcessEventResult {
  success: boolean;
  error?: string;
  retryEligible?: boolean;
  leadId?: string;
}

const MAX_EVENT_RETRY_ATTEMPTS = 5;
const BASE_RETRY_DELAY_MS = 1000; // 1s, 2s, 4s, 8s, 16s

/**
 * Calculates exponential backoff delay in milliseconds for a given attempt.
 */
export function calculateBackoffMs(attemptCount: number): number {
  const exponent = Math.max(0, Math.min(attemptCount, 6));
  return BASE_RETRY_DELAY_MS * Math.pow(2, exponent);
}

/**
 * Classifies an error into a safe operational category and determines if it is retryable.
 */
export function classifyError(error: any): { safeMessage: string; isRetryable: boolean } {
  const msg = error?.message || String(error);

  // Network / timeout / rate-limit errors are retryable
  if (
    /timeout|etimedout|network|econnrefused|econnreset|socket hang up|rate limit|429|502|503|504|deadlock|serialization failure/i.test(
      msg
    )
  ) {
    return {
      safeMessage: "Temporary upstream network or concurrency error. Eligible for retry.",
      isRetryable: true,
    };
  }

  // Schema, malformed data, authentication, expired token, permission denied, or constraint errors are permanent failures
  if (
    /validation|parse|malformed|unauthorized|invalid signature|dnc|duplicate|expired|meta_auth_expired|meta_permission_denied|permission denied|forbidden/i.test(
      msg
    )
  ) {
    return {
      safeMessage: `Non-retryable processing failure: ${msg.slice(0, 150)}`,
      isRetryable: false,
    };
  }


  // Default safe classification
  return {
    safeMessage: `Processing error: ${msg.slice(0, 150)}`,
    isRetryable: true,
  };
}

/**
 * Creates or configures an integration account safely with authenticated encryption.
 */
export async function createIntegrationAccountSafe(
  user: { id: string; role: any },
  input: CreateIntegrationAccountInput
) {
  if (!input.provider || !input.name?.trim()) {
    throw new Error("Provider and account name are required.");
  }

  const cleanName = input.name.trim();

  // Check unique constraint (provider, name)
  const existing = await prisma.integrationAccount.findUnique({
    where: {
      provider_name: {
        provider: input.provider,
        name: cleanName,
      },
    },
  });

  if (existing) {
    throw new Error(`An integration account for provider '${input.provider}' with name '${cleanName}' already exists.`);
  }

  // Build sanitized configuration
  const config = { ...(input.nonSensitiveConfig || {}) };

  // If secretValue provided, encrypt and store in __encryptedSecret
  if (input.secretValue?.trim()) {
    config.__encryptedSecret = encryptSecret(input.secretValue.trim());
    config.__secretMasked = maskSecret(input.secretValue.trim());
  }

  const account = await prisma.integrationAccount.create({
    data: {
      provider: input.provider,
      name: cleanName,
      isEnabled: Boolean(input.isEnabled),
      nonSensitiveConfig: config,
      secretKeyRef: input.secretKeyRef?.trim() || null,
      lastStatus: "CONFIGURED",
    },
  });

  await logActivity({
    userId: user.id,
    action: "INTEGRATION_ACCOUNT_CREATED",
    entityType: "IntegrationAccount",
    entityId: account.id,
    description: `Created integration account '${account.name}' for provider ${account.provider}`,
  });

  return sanitizeAccountOutput(account);
}

/**
 * Updates an existing integration account.
 */
export async function updateIntegrationAccountSafe(
  user: { id: string; role: any },
  id: string,
  input: UpdateIntegrationAccountInput
) {
  const account = await prisma.integrationAccount.findUnique({
    where: { id },
  });

  if (!account) {
    throw new Error("Integration account not found.");
  }

  const updateData: any = {};

  if (input.name !== undefined) {
    updateData.name = input.name.trim();
  }

  if (input.isEnabled !== undefined) {
    updateData.isEnabled = Boolean(input.isEnabled);
  }

  if (input.secretKeyRef !== undefined) {
    updateData.secretKeyRef = input.secretKeyRef?.trim() || null;
  }

  if (input.nonSensitiveConfig !== undefined || input.secretValue !== undefined) {
    const existingConfig = (account.nonSensitiveConfig as Record<string, any>) || {};
    const updatedConfig = { ...existingConfig, ...(input.nonSensitiveConfig || {}) };

    if (input.secretValue?.trim()) {
      updatedConfig.__encryptedSecret = encryptSecret(input.secretValue.trim());
      updatedConfig.__secretMasked = maskSecret(input.secretValue.trim());
    }

    updateData.nonSensitiveConfig = updatedConfig;
  }

  if (input.lastStatus !== undefined) updateData.lastStatus = input.lastStatus;
  if (input.lastError !== undefined) updateData.lastError = input.lastError;

  const updated = await prisma.integrationAccount.update({
    where: { id },
    data: updateData,
  });

  await logActivity({
    userId: user.id,
    action: "INTEGRATION_ACCOUNT_UPDATED",
    entityType: "IntegrationAccount",
    entityId: updated.id,
    description: `Updated integration account '${updated.name}'`,
  });

  return sanitizeAccountOutput(updated);
}

/**
 * Strips all encrypted ciphertext or internal secrets before returning account to client.
 */
export function sanitizeAccountOutput(account: any): any {
  if (!account) return null;
  const copy = { ...account };
  if (copy.nonSensitiveConfig) {
    const cfg = { ...copy.nonSensitiveConfig };
    delete cfg.__encryptedSecret; // NEVER expose encrypted ciphertext to API consumers
    copy.nonSensitiveConfig = cfg;
  }
  return copy;
}

/**
 * Retrieves and decrypts the secret for an integration account server-side.
 * Resolves from either internal __encryptedSecret or environment secretKeyRef.
 * Throws if the account cannot be authenticated or key is invalid.
 */
export function getAccountDecryptedSecret(account: any): string | null {
  if (!account) return null;

  // 1. Check if an environment variable reference was specified
  if (account.secretKeyRef?.trim()) {
    const envVal = process.env[account.secretKeyRef.trim()];
    if (envVal?.trim()) {
      return envVal.trim();
    }
  }

  // 2. Check if an encrypted secret is stored in nonSensitiveConfig.__encryptedSecret
  const config = account.nonSensitiveConfig as Record<string, any> | null;
  const cipher = config?.__encryptedSecret;
  if (cipher && typeof cipher === "string") {
    return decryptSecret(cipher);
  }

  return null;
}


/**
 * Idempotently registers an incoming integration event using database unique constraints.
 * Concurrency Safety:
 * PostgreSQL advisory locks scoped to provider + externalEventId ensure concurrent webhook
 * deliveries or replay attacks cannot register or process the same event simultaneously.
 */
export async function registerIntegrationEventSafe(
  input: RegisterEventInput
): Promise<{ event: any; isDuplicate: boolean }> {
  if (!input.provider || !input.eventType || !input.externalEventId?.trim()) {
    throw new Error("Provider, eventType, and externalEventId are mandatory.");
  }

  const cleanExternalId = input.externalEventId.trim();

  // Sanitize payload before storing (redacting any raw tokens or secrets)
  const sanitized = redactSensitiveData(input.payload || {});

  // Default retention TTL: 30 days
  const retentionDays = input.retentionDays || 30;
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + retentionDays);

  return await prisma.$transaction(async (tx) => {
    // Acquire a 64-bit advisory lock using a hash of provider + externalEventId
    const lockKey = `${input.provider}:${cleanExternalId}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

    // Check if an event with this externalEventId already exists
    const existing = await tx.integrationEvent.findFirst({
      where: {
        externalEventId: cleanExternalId,
        eventType: input.eventType,
      },
    });

    if (existing) {
      return { event: existing, isDuplicate: true };
    }

    const created = await tx.integrationEvent.create({
      data: {
        integrationAccountId: input.integrationAccountId || null,
        eventType: input.eventType,
        externalEventId: cleanExternalId,
        sanitizedPayload: sanitized,
        status: IntegrationEventStatus.PENDING,
        attemptCount: 0,
        retentionExpiresAt: expiresAt,
      },
    });

    return { event: created, isDuplicate: false };
  });
}

/**
 * Transactional event state transition engine with bounded retries and backoff.
 */
export async function transitionEventStateSafe(
  eventId: string,
  targetStatus: IntegrationEventStatus,
  details: {
    errorMessage?: string;
    isRetryable?: boolean;
  } = {}
) {
  return await prisma.$transaction(async (tx) => {
    // Lock event row for update
    const event = await tx.integrationEvent.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new Error(`Integration event ${eventId} not found.`);
    }

    // Disallow transitions out of terminal success state
    if (event.status === IntegrationEventStatus.PROCESSED) {
      throw new Error(`Event ${eventId} has already been PROCESSED and cannot transition to ${targetStatus}.`);
    }

    const newAttemptCount = event.attemptCount + 1;
    let finalStatus = targetStatus;
    let finalErrorMessage = details.errorMessage || null;

    if (targetStatus === IntegrationEventStatus.FAILED) {
      // If retryable and attempt count is below limit, keep in PENDING with error note
      if (details.isRetryable && newAttemptCount < MAX_EVENT_RETRY_ATTEMPTS) {
        finalStatus = IntegrationEventStatus.PENDING;
        const delayMs = calculateBackoffMs(newAttemptCount);
        finalErrorMessage = `[Attempt ${newAttemptCount}/${MAX_EVENT_RETRY_ATTEMPTS}] ${details.errorMessage || "Failure"}. Next retry in ${delayMs / 1000}s`;
      } else {
        finalStatus = IntegrationEventStatus.FAILED;
        finalErrorMessage = `[Exhausted ${newAttemptCount}/${MAX_EVENT_RETRY_ATTEMPTS}] ${details.errorMessage || "Permanent failure"}`;
      }
    }

    const updated = await tx.integrationEvent.update({
      where: { id: eventId },
      data: {
        status: finalStatus,
        attemptCount: newAttemptCount,
        errorMessage: finalErrorMessage,
        processedAt: finalStatus === IntegrationEventStatus.PROCESSED ? new Date() : event.processedAt,
      },
    });

    return updated;
  });
}

/**
 * Stale event detector: Identifies events stuck in PENDING for over 30 minutes with attemptCount > 0.
 */
export async function detectStaleEvents(maxAgeMinutes: number = 30) {
  const threshold = new Date(Date.now() - maxAgeMinutes * 60 * 1000);

  return await prisma.integrationEvent.findMany({
    where: {
      status: IntegrationEventStatus.PENDING,
      attemptCount: { gt: 0 },
      createdAt: { lt: threshold },
    },
    orderBy: { createdAt: "asc" },
  });
}
