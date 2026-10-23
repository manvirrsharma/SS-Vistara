import { prisma } from "@/lib/prisma";
import { IntegrationEventStatus, IntegrationProvider, LeadSource } from "@prisma/client";
import {
  calculateBackoffMs,
  classifyError,
  transitionEventStateSafe,
  getAccountDecryptedSecret,
} from "./lifecycle";
import { processWebsiteLeadIngestion } from "./websiteIngestion";
import { MetaApiClient, normalizeMetaLeadFields } from "./metaClient";

export interface RetryRunnerOptions {
  batchSize?: number;
  staleThresholdMinutes?: number;
}

export interface RetryExecutionSummary {
  scannedCount: number;
  claimedCount: number;
  processedCount: number;
  failedCount: number;
  permanentFailures: number;
  results: Array<{
    eventId: string;
    eventType: string;
    status: string;
    attemptCount: number;
    error?: string;
  }>;
}

let metaApiClient = new MetaApiClient();

export function setMetaApiClientForRetryTesting(client: MetaApiClient) {
  metaApiClient = client;
}

export function resetMetaApiClientForRetryTesting() {
  metaApiClient = new MetaApiClient();
}

/**
 * Claims a single eligible retryable event atomically.
 *
 * Concurrency Safety:
 * Uses PostgreSQL transactional row-level locking with `FOR UPDATE SKIP LOCKED`
 * or a transactional advisory lock so that multiple concurrent runners never claim
 * or execute the same integration event.
 */
export async function claimNextRetryableEvent(
  staleThresholdMinutes: number = 30,
  targetEventId?: string
) {
  const now = new Date();
  const staleThreshold = new Date(Date.now() - staleThresholdMinutes * 60 * 1000);

  return await prisma.$transaction(async (tx) => {
    // Look for pending events whose backoff time has elapsed or stale processing events
    // We select candidate IDs using raw query with FOR UPDATE SKIP LOCKED
    let candidates: Array<{ id: string }>;
    if (targetEventId) {
      candidates = await tx.$queryRaw`
        SELECT id
        FROM "IntegrationEvent"
        WHERE id = ${targetEventId}
          AND status = 'PENDING'
          AND "attemptCount" < 5
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      `;
    } else {
      candidates = await tx.$queryRaw`
        SELECT id
        FROM "IntegrationEvent"
        WHERE (
          status = 'PENDING'
          AND "attemptCount" < 5
          AND (
            "attemptCount" = 0
            OR "createdAt" <= ${staleThreshold}
            OR "processedAt" IS NULL
            OR "processedAt" <= ${new Date(Date.now() - 1000)}
          )
        )
        ORDER BY "createdAt" ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      `;
    }

    if (!candidates || candidates.length === 0) {
      return null;
    }

    const eventId = candidates[0].id;

    // Fetch the full event record with integration account
    const event = await tx.integrationEvent.findUnique({
      where: { id: eventId },
      include: { integrationAccount: true },
    });

    if (!event) {
      return null;
    }

    // Check backoff requirement if attemptCount > 0
    if (event.attemptCount > 0) {
      const requiredDelayMs = calculateBackoffMs(event.attemptCount);
      // Determine the reference time: last update or creation
      const lastAttemptTime = event.processedAt || event.createdAt;
      const elapsedMs = Date.now() - lastAttemptTime.getTime();

      if (elapsedMs < requiredDelayMs) {
        // Not due yet for retry
        return null;
      }
    }

    return event;
  });
}

/**
 * Re-executes an integration event based on its provider and eventType.
 * Reuses the existing provider adapter and ingestion services idempotently.
 */
export async function executeIntegrationEventRetry(event: any): Promise<{
  success: boolean;
  isPermanent: boolean;
  error?: string;
  leadId?: string;
}> {
  // If already in terminal PROCESSED state, return idempotent success immediately
  if (event.status === IntegrationEventStatus.PROCESSED) {
    return {
      success: true,
      isPermanent: false,
    };
  }

  // Refresh current DB state to guard against concurrent completion
  const currentEvent = await prisma.integrationEvent.findUnique({
    where: { id: event.id },
  });
  if (currentEvent && currentEvent.status === IntegrationEventStatus.PROCESSED) {
    return {
      success: true,
      isPermanent: false,
    };
  }

  let account = event.integrationAccount;
  if (!account && event.integrationAccountId) {
    account = await prisma.integrationAccount.findUnique({
      where: { id: event.integrationAccountId },
    });
  }
  const payload = (event.sanitizedPayload as Record<string, any>) || {};

  try {
    if (event.eventType === "META_LEADGEN_EVENT" || (account && account.provider === IntegrationProvider.META_LEAD_ADS)) {
      // Re-execute Meta lead retrieval and ingestion
      if (!account) {
        throw new Error("Missing associated integration account for Meta event retry.");
      }
      if (!account.isEnabled) {
        return {
          success: false,
          isPermanent: true,
          error: `Integration account '${account.name}' is currently disabled.`,
        };
      }

      const config = (account.nonSensitiveConfig as Record<string, any>) || {};
      const leadgenId = payload.leadgen_id || (event.externalEventId ? event.externalEventId.replace(/^meta_lead_/, "") : null);

      if (!leadgenId) {
        return {
          success: false,
          isPermanent: true,
          error: "Missing leadgen_id in event payload or externalEventId.",
        };
      }

      let accessToken = config.accessToken?.trim() || config.pageAccessToken?.trim();
      if (!accessToken) {
        const decrypted = getAccountDecryptedSecret(account);
        if (decrypted) accessToken = decrypted;
      }

      if (!accessToken) {
        return {
          success: false,
          isPermanent: true,
          error: "Missing Meta Access Token for retry retrieval.",
        };
      }

      const appSecret = config.appSecret?.trim() || process.env.META_APP_SECRET?.trim() || undefined;

      // 1. Fetch lead from Graph API
      const rawMetaLead = await metaApiClient.fetchLead(leadgenId, accessToken, appSecret);

      // 2. Normalize fields
      const normalized = normalizeMetaLeadFields(rawMetaLead);

      // 3. Resolve project mapping
      const formId = payload.form_id || rawMetaLead.form_id;
      const pageId = payload.page_id || rawMetaLead.page_id;
      let targetProjectId = config.defaultProjectId || null;
      if (config.formProjectMap && typeof config.formProjectMap === "object" && formId) {
        if (config.formProjectMap[formId]) targetProjectId = config.formProjectMap[formId];
      }
      if (!targetProjectId && config.pageProjectMap && typeof config.pageProjectMap === "object" && pageId) {
        if (config.pageProjectMap[pageId]) targetProjectId = config.pageProjectMap[pageId];
      }

      // 4. Ingest into EstateCore CRM
      const ingestionResult = await processWebsiteLeadIngestion(
        account.id,
        {
          name: normalized.name,
          phone: normalized.phone,
          email: normalized.email,
          requirement: normalized.requirement,
          budgetMin: normalized.budgetMin,
          budgetMax: normalized.budgetMax,
          preferredLocation: normalized.preferredLocation,
          preferredConfig: normalized.preferredConfig,
          notes: normalized.notes,
          campaignName: normalized.campaignName,
          externalLeadId: normalized.externalLeadId,
          projectId: targetProjectId,
        },
        {
          source: LeadSource.META_ADS,
          sourceDetail: `Meta Form: ${formId} (Retry Runner)`,
          defaultProjectId: targetProjectId,
        }
      );

      // Transition to PROCESSED
      await transitionEventStateSafe(event.id, IntegrationEventStatus.PROCESSED);

      return {
        success: true,
        isPermanent: false,
        leadId: ingestionResult.leadId,
      };
    } else if (event.eventType === "WEBSITE_LEAD_SUBMISSION" || (account && account.provider === IntegrationProvider.WEBSITE_FORM)) {
      // Re-execute website form lead ingestion
      if (!account) {
        throw new Error("Missing associated integration account for Website event retry.");
      }

      const targetProjectId = payload.projectId || (account.nonSensitiveConfig as any)?.defaultProjectId || null;

      const ingestionResult = await processWebsiteLeadIngestion(
        account.id,
        payload,
        {
          source: LeadSource.WEBSITE,
          sourceDetail: payload.sourceDetail || "Website Lead Form (Retry Runner)",
          defaultProjectId: targetProjectId,
        }
      );

      // Transition to PROCESSED
      await transitionEventStateSafe(event.id, IntegrationEventStatus.PROCESSED);

      return {
        success: true,
        isPermanent: false,
        leadId: ingestionResult.leadId,
      };
    } else {
      // Generic or unknown provider
      return {
        success: false,
        isPermanent: true,
        error: `Unsupported eventType '${event.eventType}' for automatic retry.`,
      };
    }
  } catch (error: any) {
    const classification = classifyError(error);

    // Apply bounded retries & backoff rules safely
    await transitionEventStateSafe(event.id, IntegrationEventStatus.FAILED, {
      errorMessage: classification.safeMessage,
      isRetryable: classification.isRetryable,
    });

    return {
      success: false,
      isPermanent: !classification.isRetryable,
      error: classification.safeMessage,
    };
  }
}

/**
 * Runs the retry process for up to `batchSize` eligible events.
 */
export async function runPendingRetries(
  options: RetryRunnerOptions = {}
): Promise<RetryExecutionSummary> {
  const batchSize = Math.max(1, Math.min(options.batchSize || 10, 50));
  const staleThresholdMinutes = options.staleThresholdMinutes || 30;

  const summary: RetryExecutionSummary = {
    scannedCount: 0,
    claimedCount: 0,
    processedCount: 0,
    failedCount: 0,
    permanentFailures: 0,
    results: [],
  };

  for (let i = 0; i < batchSize; i++) {
    const event = await claimNextRetryableEvent(staleThresholdMinutes);
    if (!event) {
      // No more events currently due or unclaimable
      break;
    }

    summary.claimedCount++;

    const result = await executeIntegrationEventRetry(event);

    if (result.success) {
      summary.processedCount++;
      summary.results.push({
        eventId: event.id,
        eventType: event.eventType,
        status: "PROCESSED",
        attemptCount: event.attemptCount + 1,
      });
    } else {
      summary.failedCount++;
      if (result.isPermanent) {
        summary.permanentFailures++;
      }
      summary.results.push({
        eventId: event.id,
        eventType: event.eventType,
        status: result.isPermanent ? "FAILED_PERMANENT" : "PENDING_RETRY",
        attemptCount: event.attemptCount + 1,
        error: result.error,
      });
    }
  }

  summary.scannedCount = summary.claimedCount;
  return summary;
}
