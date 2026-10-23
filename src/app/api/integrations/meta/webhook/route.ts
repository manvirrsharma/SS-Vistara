import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { IntegrationProvider, IntegrationEventStatus, LeadSource } from "@prisma/client";
import {
  getAccountDecryptedSecret,
  registerIntegrationEventSafe,
  transitionEventStateSafe,
  classifyError,
} from "@/lib/integrations/lifecycle";
import { verifyHmacSignature, redactSensitiveData } from "@/lib/integrations/crypto";
import { MetaApiClient, normalizeMetaLeadFields } from "@/lib/integrations/metaClient";
import { processWebsiteLeadIngestion } from "@/lib/integrations/websiteIngestion";

export const dynamic = "force-dynamic";

// Maximum allowable payload size (256KB) for Meta webhook batch notifications
const MAX_META_PAYLOAD_BYTES = 256 * 1024;

/**
 * Global or injected Meta API Client instance (can be swapped in tests).
 */
let metaApiClientInstance = new MetaApiClient();

export function setMetaApiClientForTesting(client: MetaApiClient) {
  metaApiClientInstance = client;
}

export function resetMetaApiClientForTesting() {
  metaApiClientInstance = new MetaApiClient();
}

/**
 * GET: Meta Webhook Challenge Verification
 * Meta documentation:
 * https://developers.facebook.com/docs/graph-api/webhooks/getting-started#verification-requests
 * Query params: hub.mode, hub.challenge, hub.verify_token
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  const accountId = searchParams.get("accountId");

  if (!mode || !challenge || !token) {
    return new NextResponse("Missing hub verification parameters", { status: 400 });
  }

  if (mode !== "subscribe") {
    return new NextResponse("Forbidden: Invalid hub.mode", { status: 403 });
  }

  // 1. Locate matching Meta Integration Account
  // If accountId provided in query string, verify directly against that account
  // Otherwise, match against any active META_LEAD_ADS account configured with this verifyToken
  let matchingAccount = null;

  if (accountId) {
    matchingAccount = await prisma.integrationAccount.findUnique({
      where: { id: accountId },
    });
  } else {
    // Scan active META_LEAD_ADS accounts
    const accounts = await prisma.integrationAccount.findMany({
      where: {
        provider: IntegrationProvider.META_LEAD_ADS,
        isEnabled: true,
      },
    });

    for (const acc of accounts) {
      const cfg = (acc.nonSensitiveConfig as Record<string, any>) || {};
      if (cfg.verifyToken && String(cfg.verifyToken).trim() === token.trim()) {
        matchingAccount = acc;
        break;
      }
    }
  }

  if (!matchingAccount || matchingAccount.provider !== IntegrationProvider.META_LEAD_ADS) {
    return new NextResponse("Forbidden: Webhook verification token not recognized", { status: 403 });
  }

  const config = (matchingAccount.nonSensitiveConfig as Record<string, any>) || {};
  const expectedToken = config.verifyToken || config.webhookVerifyToken;

  if (!expectedToken || String(expectedToken).trim() !== token.trim()) {
    return new NextResponse("Forbidden: Webhook verification token mismatch", { status: 403 });
  }

  // Return the raw challenge string as plain text with HTTP 200
  return new NextResponse(challenge, {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

/**
 * POST: Meta Webhook Event Notification Handler
 * Handles `leadgen` change events emitted by Facebook Pages.
 * Verifies `X-Hub-Signature-256` header using the configured Meta App Secret.
 */
export async function POST(req: NextRequest) {
  // 1. Enforce payload size limit
  let rawBodyText = "";
  try {
    rawBodyText = await req.text();
  } catch {
    return NextResponse.json({ error: "Failed to read request body" }, { status: 400 });
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > MAX_META_PAYLOAD_BYTES) {
    return NextResponse.json({ error: "Payload exceeds maximum allowed size" }, { status: 413 });
  }

  // 2. Parse JSON
  let webhookPayload: any;
  try {
    webhookPayload = JSON.parse(rawBodyText);
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload" }, { status: 400 });
  }

  if (!webhookPayload || webhookPayload.object !== "page" || !Array.isArray(webhookPayload.entry)) {
    // Meta requires non-page objects or malformed events to be acknowledged with 200 or 400
    return NextResponse.json({ error: "Unsupported webhook object or missing entries" }, { status: 400 });
  }

  // 3. Extract Meta Signature Header (X-Hub-Signature-256: sha256=<hex>)
  const hubSignature = req.headers.get("x-hub-signature-256") || req.headers.get("x-hub-signature");
  if (!hubSignature) {
    return NextResponse.json({ error: "Missing x-hub-signature-256 header" }, { status: 401 });
  }
  const cleanSignatureHex = hubSignature.replace(/^sha256=/i, "").trim();

  // 4. Resolve Target Integration Accounts & Verify Signatures
  const { searchParams } = new URL(req.url);
  const targetAccountId = searchParams.get("accountId") || req.headers.get("x-estatecore-account-id");

  // Fetch active META_LEAD_ADS accounts
  const activeMetaAccounts = await prisma.integrationAccount.findMany({
    where: {
      provider: IntegrationProvider.META_LEAD_ADS,
      ...(targetAccountId ? { id: targetAccountId } : {}),
    },
  });

  if (activeMetaAccounts.length === 0) {
    return NextResponse.json(
      { error: "No matching Meta Lead Ads integration account configured" },
      { status: 404 }
    );
  }

  // Helper to resolve an account's appSecret
  function resolveAppSecret(acc: any): string | null {
    const cfg = (acc.nonSensitiveConfig as Record<string, any>) || {};
    let sec = cfg.appSecret?.trim() || process.env.META_APP_SECRET?.trim() || null;
    if (!sec) {
      try {
        sec = getAccountDecryptedSecret(acc);
      } catch (e) {
        console.error("Failed to decrypt secret for account", acc.id, e);
      }
    }
    return sec;
  }

  // 5. Check if at least one applicable account validates the signature
  let verifiedAccountForPayload: any = null;
  for (const acc of activeMetaAccounts) {
    const sec = resolveAppSecret(acc);
    if (sec && verifyHmacSignature(rawBodyText, sec, cleanSignatureHex)) {
      verifiedAccountForPayload = acc;
      break;
    }
  }

  if (!verifiedAccountForPayload) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid x-hub-signature-256 signature" },
      { status: 401 }
    );
  }

  // Helper to map a Page ID to its specific IntegrationAccount
  function findAccountForPage(pageId: string) {
    // If targetAccountId explicitly requested, enforce it
    if (targetAccountId) {
      return activeMetaAccounts.find((a) => a.id === targetAccountId) || null;
    }
    // Match Page ID against config.pageId or config.pageIds
    for (const acc of activeMetaAccounts) {
      const cfg = (acc.nonSensitiveConfig as Record<string, any>) || {};
      if (cfg.pageId === pageId || (Array.isArray(cfg.pageIds) && cfg.pageIds.includes(pageId))) {
        return acc;
      }
    }
    // Fallback: If only one active account exists and verified signature, use it
    if (activeMetaAccounts.length === 1 && verifiedAccountForPayload) {
      return verifiedAccountForPayload;
    }
    return null;
  }

  // 6. Process Entries and Changes safely per entry
  const processingResults: any[] = [];

  for (const entry of webhookPayload.entry) {
    const pageId = entry.id;
    const changes = entry.changes || [];

    // Resolve specific account for this Page ID
    const accountForEntry = findAccountForPage(pageId);

    if (!accountForEntry) {
      processingResults.push({
        pageId,
        status: "UNMAPPED_PAGE",
        error: `Page ID '${pageId}' is not mapped to any configured Meta integration account`,
      });
      continue;
    }

    if (!accountForEntry.isEnabled) {
      processingResults.push({
        pageId,
        status: "ACCOUNT_DISABLED",
        error: `Integration account '${accountForEntry.name}' is disabled`,
      });
      continue;
    }

    const config = (accountForEntry.nonSensitiveConfig as Record<string, any>) || {};
    const appSecret = resolveAppSecret(accountForEntry);

    for (const change of changes) {
      if (change.field !== "leadgen") {
        continue;
      }

      const val = change.value || {};
      const leadgenId = val.leadgen_id;
      const formId = val.form_id;

      if (!leadgenId) {
        continue;
      }

      // Check form filters if account restricts to specific form IDs
      if (config.allowedFormIds && Array.isArray(config.allowedFormIds) && config.allowedFormIds.length > 0) {
        if (!config.allowedFormIds.includes(formId)) {
          processingResults.push({
            leadgenId,
            status: "IGNORED_UNMAPPED_FORM",
            error: `Form ID '${formId}' is not in allowedFormIds for account '${accountForEntry.name}'`,
          });
          continue;
        }
      }


      // 7. Idempotently Register Integration Event
      // Idempotency key is the unique Meta leadgen_id
      const idempotencyKey = `meta_lead_${leadgenId}`;
      let registeredEvent: any;
      let isDuplicate = false;

      try {
        const reg = await registerIntegrationEventSafe({
          integrationAccountId: accountForEntry.id,
          provider: IntegrationProvider.META_LEAD_ADS,
          eventType: "META_LEADGEN_EVENT",
          externalEventId: idempotencyKey,
          payload: redactSensitiveData(val),
        });
        registeredEvent = reg.event;
        isDuplicate = reg.isDuplicate;
      } catch (err: any) {
        console.error("Failed to register Meta integration event:", err);
        continue;
      }

      // If already PROCESSED, skip redundant Graph API fetch & lead creation
      if (isDuplicate && registeredEvent.status === IntegrationEventStatus.PROCESSED) {
        processingResults.push({
          leadgenId,
          status: "ALREADY_PROCESSED",
          eventId: registeredEvent.id,
        });
        continue;
      }

      // 8. Fetch Lead Details from Meta Graph API using Access Token
      let accessToken = config.accessToken?.trim() || config.pageAccessToken?.trim();
      if (!accessToken) {
        try {
          const decrypted = getAccountDecryptedSecret(accountForEntry);
          if (decrypted) accessToken = decrypted;
        } catch (e) {
          console.error("Failed to resolve Meta access token", e);
        }
      }

      if (!accessToken) {
        const errorMsg = "Missing Meta Access Token for lead data retrieval.";
        await transitionEventStateSafe(registeredEvent.id, IntegrationEventStatus.FAILED, {
          errorMessage: errorMsg,
          isRetryable: false,
        });
        processingResults.push({ leadgenId, status: "FAILED", error: errorMsg });
        continue;
      }

      try {
        // Retrieve full lead object from Meta Graph API
        const rawMetaLead = await metaApiClientInstance.fetchLead(leadgenId, accessToken, appSecret || undefined);

        // Normalize Meta fields into standard EstateCore schema
        const normalized = normalizeMetaLeadFields(rawMetaLead);

        // Resolve Project Mapping:
        // Priority: 1. formProjectMap[formId], 2. pageProjectMap[pageId], 3. account defaultProjectId
        let targetProjectId = config.defaultProjectId || null;
        if (config.formProjectMap && typeof config.formProjectMap === "object") {
          if (config.formProjectMap[formId]) {
            targetProjectId = config.formProjectMap[formId];
          }
        }
        if (!targetProjectId && config.pageProjectMap && typeof config.pageProjectMap === "object") {
          if (config.pageProjectMap[pageId]) {
            targetProjectId = config.pageProjectMap[pageId];
          }
        }

        // Ingest through shared, concurrency-safe ingestion pipeline
        const ingestionResult = await processWebsiteLeadIngestion(
          accountForEntry.id,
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
            sourceDetail: `Meta Form: ${formId} (Page: ${pageId || "N/A"})`,
            defaultProjectId: targetProjectId,
          }
        );

        // Transition event to PROCESSED
        await transitionEventStateSafe(registeredEvent.id, IntegrationEventStatus.PROCESSED);

        // Update account health metadata
        await prisma.integrationAccount.update({
          where: { id: accountForEntry.id },
          data: {
            lastSyncAt: new Date(),
            lastStatus: "HEALTHY",
            lastError: null,
          },
        });

        processingResults.push({
          leadgenId,
          status: "SUCCESS",
          outcome: ingestionResult.outcome,
          leadId: ingestionResult.leadId || null,
          contactId: ingestionResult.contactId || null,
          eventId: registeredEvent.id,
        });
      } catch (fetchOrIngestError: any) {
        console.error("Failed to process Meta leadgen event", leadgenId, fetchOrIngestError);

        const classification = classifyError(fetchOrIngestError);

        await transitionEventStateSafe(registeredEvent.id, IntegrationEventStatus.FAILED, {
          errorMessage: classification.safeMessage,
          isRetryable: classification.isRetryable,
        });

        await prisma.integrationAccount.update({
          where: { id: accountForEntry.id },
          data: {
            lastError: classification.safeMessage,
            lastStatus: "ERROR",
          },
        });

        processingResults.push({
          leadgenId,
          status: "FAILED",
          error: classification.safeMessage,
          retryable: classification.isRetryable,
        });
      }
    }
  }

  // Meta Webhook protocol expects HTTP 200 OK once the batch is accepted
  return NextResponse.json({
    success: true,
    processedCount: processingResults.length,
    results: processingResults,
  });
}
