import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { IntegrationProvider, IntegrationEventStatus } from "@prisma/client";
import {
  getAccountDecryptedSecret,
  registerIntegrationEventSafe,
  transitionEventStateSafe,
  classifyError,
} from "@/lib/integrations/lifecycle";
import { verifyHmacSignature, redactSensitiveData } from "@/lib/integrations/crypto";
import { processWebsiteLeadIngestion } from "@/lib/integrations/websiteIngestion";

export const dynamic = "force-dynamic";

import { getClientIp, checkRateLimit } from "@/lib/integrations/rateLimiter";

// Payload size limit: 128KB maximum for lead form JSON
const MAX_PAYLOAD_BYTES = 128 * 1024;

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const origin = req.headers.get("origin") || req.headers.get("referer") || "";

  // 1. Rate limiting by IP (60 requests per minute)
  const rateLimitResult = await checkRateLimit(`website_leads_ip:${clientIp}`, {
    limit: 60,
    windowMs: 60000,
  });

  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimitResult.retryAfterSeconds),
          "X-RateLimit-Limit": String(rateLimitResult.limit),
          "X-RateLimit-Remaining": String(rateLimitResult.remaining),
        },
      }
    );
  }

  // 2. Read raw payload text to check size and enable cryptographic verification
  let rawBodyText = "";
  try {
    rawBodyText = await req.text();
  } catch {
    return NextResponse.json({ error: "Failed to read request body." }, { status: 400 });
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > MAX_PAYLOAD_BYTES) {
    return NextResponse.json(
      { error: "Payload exceeds maximum allowed size (128KB)." },
      { status: 413 }
    );
  }

  // 3. Parse JSON safely
  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBodyText);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json({ error: "Invalid JSON payload structure." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload." }, { status: 400 });
  }

  // 4. Identify Integration Account
  // The client may provide accountId in URL search params (?accountId=...),
  // header (x-estatecore-account-id), or inside the payload body.
  const { searchParams } = new URL(req.url);
  const accountId =
    searchParams.get("accountId") ||
    req.headers.get("x-estatecore-account-id") ||
    payload.accountId;

  if (!accountId || typeof accountId !== "string") {
    return NextResponse.json(
      { error: "Missing required integration account identifier." },
      { status: 400 }
    );
  }

  // Rate limiting by Account ID (e.g. 120 per minute per account)
  const accountRateLimit = await checkRateLimit(`acc:${accountId}`, {
    limit: 120,
    windowMs: 60000,
  });

  if (!accountRateLimit.allowed) {
    return NextResponse.json(
      { error: "Account rate limit exceeded. Please back off." },
      {
        status: 429,
        headers: {
          "Retry-After": String(accountRateLimit.retryAfterSeconds),
          "X-RateLimit-Limit": String(accountRateLimit.limit),
          "X-RateLimit-Remaining": String(accountRateLimit.remaining),
        },
      }
    );
  }

  // 5. Fetch Integration Account
  const account = await prisma.integrationAccount.findUnique({
    where: { id: accountId },
  });

  if (!account || account.provider !== IntegrationProvider.WEBSITE_FORM) {
    return NextResponse.json(
      { error: "Integration account not found or invalid provider." },
      { status: 404 }
    );
  }

  if (!account.isEnabled) {
    return NextResponse.json(
      { error: "Integration account is currently disabled." },
      { status: 403 }
    );
  }

  // 6. Security Authentication: Validate API Key or HMAC Signature
  // Supports either:
  // Option A: x-estatecore-signature: sha256=<hex> or raw hex (HMAC-SHA256 of rawBodyText with secret)
  // Option B: Authorization: Bearer <secret> or x-estatecore-api-key: <secret>
  let secret: string | null = null;
  try {
    secret = getAccountDecryptedSecret(account);
  } catch (err: any) {
    console.error("Failed to decrypt integration secret for account", accountId, err);
    return NextResponse.json(
      { error: "Server configuration error: Integration security key unavailable." },
      { status: 500 }
    );
  }

  if (!secret) {
    return NextResponse.json(
      { error: "Integration account has no active secret or signing key configured." },
      { status: 401 }
    );
  }

  const signatureHeader = req.headers.get("x-estatecore-signature");
  const apiKeyHeader = req.headers.get("x-estatecore-api-key");
  const authHeader = req.headers.get("authorization");

  let isAuthenticated = false;

  if (signatureHeader) {
    const cleanSig = signatureHeader.replace(/^sha256=/i, "").trim();
    isAuthenticated = verifyHmacSignature(rawBodyText, secret, cleanSig);
  } else if (apiKeyHeader) {
    isAuthenticated = apiKeyHeader.trim() === secret.trim();
  } else if (authHeader?.startsWith("Bearer ")) {
    isAuthenticated = authHeader.slice(7).trim() === secret.trim();
  }

  if (!isAuthenticated) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid integration signature or API key." },
      { status: 401 }
    );
  }

  // 7. Validate Allowed Origin (if configured in nonSensitiveConfig)
  const config = (account.nonSensitiveConfig as Record<string, any>) || {};
  if (config.allowedOrigins && Array.isArray(config.allowedOrigins) && config.allowedOrigins.length > 0) {
    if (origin) {
      const isOriginAllowed = config.allowedOrigins.some((allowed: string) => {
        const cleanAllowed = allowed.trim().toLowerCase();
        const cleanOrigin = origin.trim().toLowerCase();
        return cleanOrigin === cleanAllowed || cleanOrigin.startsWith(cleanAllowed);
      });
      if (!isOriginAllowed) {
        return NextResponse.json(
          { error: "Forbidden: Origin is not permitted for this integration account." },
          { status: 403 }
        );
      }
    }
  }

  // 8. Resolve Idempotency Key / Submission ID
  // Prevents repeated network requests or retries from creating duplicate events/leads
  const idempotencyKey =
    req.headers.get("x-idempotency-key")?.trim() ||
    payload.submissionId?.trim() ||
    payload.idempotencyKey?.trim() ||
    `auto_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  // 9. Register Integration Event Idempotently
  let registeredEvent: any;
  let isDuplicateEvent = false;

  try {
    const regResult = await registerIntegrationEventSafe({
      integrationAccountId: account.id,
      provider: IntegrationProvider.WEBSITE_FORM,
      eventType: "WEBSITE_LEAD_SUBMISSION",
      externalEventId: idempotencyKey,
      payload: redactSensitiveData(payload),
    });

    registeredEvent = regResult.event;
    isDuplicateEvent = regResult.isDuplicate;
  } catch (err: any) {
    console.error("Failed to register integration event:", err);
    return NextResponse.json(
      { error: "Failed to register integration event." },
      { status: 500 }
    );
  }

  // If this event was already processed previously, return idempotent success
  if (isDuplicateEvent && registeredEvent.status === IntegrationEventStatus.PROCESSED) {
    return NextResponse.json(
      {
        success: true,
        idempotent: true,
        eventId: registeredEvent.id,
        message: "Submission already processed previously.",
      },
      { status: 200 }
    );
  }

  // 10. Process the Website Lead Ingestion Pipeline
  try {
    const defaultProjectId = config.defaultProjectId || null;
    const result = await processWebsiteLeadIngestion(account.id, payload, defaultProjectId);

    // Transition event to PROCESSED
    await transitionEventStateSafe(registeredEvent.id, IntegrationEventStatus.PROCESSED);

    // Update account lastSyncAt and status
    await prisma.integrationAccount.update({
      where: { id: account.id },
      data: {
        lastSyncAt: new Date(),
        lastStatus: "HEALTHY",
        lastError: null,
      },
    });

    return NextResponse.json({
      success: true,
      eventId: registeredEvent.id,
      outcome: result.outcome,
      leadId: result.leadId || null,
      contactId: result.contactId || null,
      assignedTo: result.assignedToName || null,
      message: result.message,
    });
  } catch (processError: any) {
    console.error("Website lead processing failure:", processError);

    const classification = classifyError(processError);

    // Transition event status safely with backoff note
    await transitionEventStateSafe(registeredEvent.id, IntegrationEventStatus.FAILED, {
      errorMessage: classification.safeMessage,
      isRetryable: classification.isRetryable,
    });

    // Update account with last error
    await prisma.integrationAccount.update({
      where: { id: account.id },
      data: {
        lastError: classification.safeMessage,
        lastStatus: "ERROR",
      },
    });

    const isClientValidation = processError.message?.startsWith("Validation failed");
    return NextResponse.json(
      {
        error: isClientValidation ? processError.message : "Lead ingestion failed.",
        eventId: registeredEvent.id,
        retryable: classification.isRetryable,
      },
      { status: isClientValidation ? 400 : 500 }
    );
  }
}
