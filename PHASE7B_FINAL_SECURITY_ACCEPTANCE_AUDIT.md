# EstateCore — Phase 7B Final Integration Security Acceptance Audit

**Date:** October 23, 2026  
**Repository:** `D:\Apps\EstateCore`  
**Phase Under Audit:** Phase 7B (7B.1 Foundation, 7B.2 Website Leads, 7B.3 Meta Lead Ads)  
**Audit Type:** Strictly Read-Only Security & Operational Architecture Acceptance Audit  
**Verdict:** **PASS WITH CONDITIONS**

---

## 1. Executive Summary & Verdict

The integration architecture for EstateCore (Phases 7B.1, 7B.2, and 7B.3) was audited across cryptographic authenticity, replay defense, event recovery, credential security, data integrity, and centralized authorization.

- **Cryptographic Security**: Strong authenticated AES-256-GCM encryption with fail-closed key validation protects persisted tokens. Constant-time HMAC-SHA256 verification (`crypto.timingSafeEqual`) prevents timing attacks across both Meta and website form webhooks.
- **Deduplication & Concurrency**: Two-tier deduplication is enforced: (1) provider event/idempotency keys deduplicate inbound webhook deliveries; (2) PostgreSQL transactional advisory locks (`pg_advisory_xact_lock(hashtext('lead_ingest:' || phone))`) serialize parallel concurrent contact creation.
- **CRM Integrity**: Do Not Call (DNC) restrictions are strictly checked before any lead creation or staff assignment. Existing lead ownership, funnel stage, and notes are never overwritten on duplicates.
- **Verification Status**: All 11 test suites and 125 automated tests pass serially (`npx jest --runInBand`), TypeScript builds with 0 errors, and the database schema is up to date.

### Verdict: PASS WITH CONDITIONS
The foundation, website lead pipeline, and Meta Lead Ads implementation meet security and integrity standards for development and staging environments. **Live production connection to Meta requires addressing two specific operational conditions:**
1. **Background Retry Worker Condition**: While retry eligibility, exponential backoff calculations, attempt counters, and stale event detection (`detectStaleEvents`) are implemented in `src/lib/integrations/lifecycle.ts`, there is currently **no standalone background worker, cron, or queue runner** executing retries on failed/pending events. Retries only occur if the external webhook provider (Meta or client website) resends the notification.
2. **Meta Webhook Batch Multi-Page Routing**: When Meta batches multiple change items in a single HTTP POST across multiple Facebook Pages, `src/app/api/integrations/meta/webhook/route.ts` resolves the integration account based on the first entry. Accounts with disparate app secrets across pages require dedicated webhook endpoints or unified multi-page matching.

---

## 2. Findings Matrix

| Finding ID | Severity | Category | Affected File(s) & Lines | Title |
|---|---|---|---|---|
| **P7B-AUD-01** | **Medium** | Operational Recovery | `src/lib/integrations/lifecycle.ts` (Lines 307–375) | Absence of an automated background queue runner for internal event retries |
| **P7B-AUD-02** | **Low** | Webhook Architecture | `src/app/api/integrations/meta/webhook/route.ts` (Lines 148–168) | Account resolution assumes uniform app secret per webhook entry batch |
| **P7B-AUD-03** | **Informational** | Rate Limiting | `src/app/api/integrations/website/leads/route.ts` (Lines 24–47) | In-memory rate limiting map does not sync across multi-instance serverless deployments |

---

## 3. Detailed Audit Findings

### 3.1 P7B-AUD-01: Absence of an Automated Background Queue Worker
- **Severity:** Medium
- **Location:** [src/lib/integrations/lifecycle.ts:307-375](file:///d:/Apps/EstateCore/src/lib/integrations/lifecycle.ts#L307-L375)
- **Description:**
  `transitionEventStateSafe` calculates exponential backoff intervals (`calculateBackoffMs`) and flags retryable failures (`isRetryable: true`) by keeping them in `IntegrationEventStatus.PENDING` with an updated attempt counter. Furthermore, `detectStaleEvents` identifies events stuck in `PENDING` for over 30 minutes.
  However, there is no background worker, cron scheduler, or external message queue in the repository polling or re-executing these pending events. 
- **Impact:**
  If a temporary upstream outage occurs during Meta Graph API retrieval (`fetchLead`) and the webhook provider does not redeliver the event, the event will remain in `PENDING` with safe diagnostic error logs, but will not self-heal automatically without manual administrative re-triggering or external redelivery.
- **Evidence from Code:**
  ```typescript
  // src/lib/integrations/lifecycle.ts:333-345
  if (details.isRetryable && newAttemptCount < MAX_EVENT_RETRY_ATTEMPTS) {
    finalStatus = IntegrationEventStatus.PENDING;
    const delayMs = calculateBackoffMs(newAttemptCount);
    finalErrorMessage = `[Attempt ${newAttemptCount}/${MAX_EVENT_RETRY_ATTEMPTS}] ${details.errorMessage || "Failure"}. Next retry in ${delayMs / 1000}s`;
  }
  ```
- **Remediation / Condition for Production:**
  Add a scheduled background job (e.g. Next.js cron route, Node cron, or a simple worker process) invoking `detectStaleEvents` and re-executing pending integration events that have exceeded their backoff delay.

---

### 3.2 P7B-AUD-02: Webhook Account Resolution for Batched Multi-Page Entries
- **Severity:** Low
- **Location:** [src/app/api/integrations/meta/webhook/route.ts:148-168](file:///d:/Apps/EstateCore/src/app/api/integrations/meta/webhook/route.ts#L148-L168)
- **Description:**
  Meta webhook POST payloads can contain an array of `entry` objects. The route identifies the matching `IntegrationAccount` by reading `webhookPayload.entry[0]?.id` (Page ID). If a client agency manages multiple distinct Facebook Pages under separate Meta Developer Apps (with different App Secrets), all entries within a single POST batch are verified using the App Secret resolved from the first entry.
- **Impact:**
  In practice, Meta almost always delivers webhooks grouped by app subscription. However, if a webhook payload contained mixed entries belonging to different Meta Apps, subsequent entries in the batch would fail signature verification or project mapping.
- **Evidence from Code:**
  ```typescript
  // src/app/api/integrations/meta/webhook/route.ts:148-150
  const firstEntry = webhookPayload.entry[0];
  const pageId = firstEntry?.id;
  ```
- **Remediation:**
  Recommend clients associate all agency Facebook Pages with a single Meta Business App, or configure explicit `?accountId=<uuid>` in the webhook callback URL for distinct applications.

---

### 3.3 P7B-AUD-03: In-Memory Sliding Window Rate Limiting
- **Severity:** Informational
- **Location:** [src/app/api/integrations/website/leads/route.ts:24-47](file:///d:/Apps/EstateCore/src/app/api/integrations/website/leads/route.ts#L24-L47)
- **Description:**
  The public website ingestion route enforces rate limiting using an in-memory `Map<string, RateLimitBucket>`. 
- **Impact:**
  In a multi-instance, clustered, or serverless deployment (e.g., AWS Lambda, Vercel), each container has its own in-memory map. The effective rate limit is multiplied by the number of running instances.
- **Remediation:**
  For high-scale multi-instance cloud deployments, back the rate limiter with a shared Redis instance or reverse-proxy rate limiting (e.g., Cloudflare, NGINX).

---

## 4. In-Depth Subsystem Audits

### 4.1 Webhook Authenticity & Replay Resistance

#### Website Ingestion (`/api/integrations/website/leads`)
- **Authenticity**: Requires either (a) HMAC-SHA256 signature in `x-estatecore-signature` verified in constant time via `verifyHmacSignature`, or (b) API key / Bearer token matching the decrypted secret.
- **Account Binding**: The account ID is resolved first (`x-estatecore-account-id` or param), and authentication is strictly performed against that account's decrypted secret. Cross-account authentication is impossible.
- **Replay Resistance**: The endpoint uses `x-idempotency-key` or `submissionId` to register an event in `IntegrationEvent` with `pg_advisory_xact_lock`. If an event with the same external ID was already `PROCESSED`, it immediately returns `{ idempotent: true, success: true }` without touching the CRM tables.
- **Origin & Size Defense**: Enforces 128KB payload size cap (`Buffer.byteLength > 128KB -> 413`). Origins are validated against `config.allowedOrigins` when configured.

#### Meta Lead Ads (`/api/integrations/meta/webhook`)
- **Authenticity**: Signature verification reads the raw body text (`req.text()`) and calculates HMAC-SHA256 using the configured Meta App Secret. The computed signature is compared with `x-hub-signature-256` using `crypto.timingSafeEqual`.
- **Challenge Verification**: GET handler requires `hub.mode === "subscribe"` and verifies `hub.verify_token` against active `META_LEAD_ADS` accounts, returning the challenge text only upon exact match.
- **Replay Resistance**: Meta's unique `leadgen_id` is used as the external event identifier (`meta_lead_${leadgenId}`). Repeated webhook deliveries for the same `leadgen_id` are caught by the database unique check and skip redundant Graph API calls and lead creations.
- **Size Capping**: 256KB request cap rejects payload flooding attacks.

---

### 4.2 Credential Security & Cryptography

- **Cipher**: Authenticated `aes-256-gcm` using standard 96-bit initialization vectors (IV) and 128-bit authentication tags. Ciphertext format: `v1:<iv>:<tag>:<ciphertext>`.
- **Key Validation**: `getEncryptionKey()` enforces that `INTEGRATION_ENCRYPTION_KEY` is present and exactly 64 hexadecimal characters (32 bytes). Missing, blank, or non-hex keys trigger immediate errors (**Fail-Closed**).
- **No Hardcoded Keys**: No production encryption keys or secret values are committed in the repository.
- **Data Redaction**:
  - `sanitizeAccountOutput()` deletes `__encryptedSecret` from `nonSensitiveConfig` before accounts are serialized into responses.
  - `maskSecret()` displays at most the prefix/suffix (`••••••••••••abcd`).
  - `redactSensitiveData()` recursively scrubs tokens, secrets, signatures, and auth headers from logged payloads.
- **External Calls**: Meta Graph API requests are made exclusively over HTTPS (`https://graph.facebook.com/v21.0/`) using server-side credentials with optional `appsecret_proof`. Access tokens are never returned to the client browser.

---

### 4.3 Lead & CRM Integrity

- **Shared Pipeline Uniformity**: Both website forms and Meta Lead Ads route through `processWebsiteLeadIngestion()`, guaranteeing identical validation, normalization, and assignment rules.
- **Concurrency Locking**:
  ```sql
  SELECT pg_advisory_xact_lock(hashtext('lead_ingest:' || normalizedPhone));
  ```
  Guarantees that parallel or out-of-order submissions for the same telephone number serialize within PostgreSQL, completely preventing race conditions and duplicate contacts.
- **Non-Destructive Lead Merging**:
  When a submission matches an existing contact with an active lead:
  - Lead ownership (`assignedToId`) is **preserved**.
  - Current funnel stage (`stage`) is **preserved** (e.g. will not reset a `QUALIFIED_LEAD` or `VISIT_PLANNED` back to `NEW_LEAD`).
  - New customer notes and inquiry remarks are appended with an ISO timestamp header.
  - New project interests are linked without removing prior interests.
- **Do Not Call (DNC) Guard**:
  If `contact.doNotCall` is true:
  - Lead creation is aborted.
  - Staff auto-assignment is blocked.
  - An audit entry `LEAD_INGEST_DNC_REJECTED` is logged.
  - Returns `outcome: "DNC_REJECTED"`.
- **Project Attribution**: Client-supplied project IDs are strictly checked against active projects in the database. In Meta ingestion, project mapping is resolved server-side from `formProjectMap` or `pageProjectMap`.
- **Internal Field Scrubbing**: Injected fields such as `stage`, `ownerId`, `assignedToId`, `role`, or `doNotCall` overrides are stripped before persistence.

---

### 4.4 Authorization & Privacy Scope

- **Centralized Authorization**:
  - Management endpoints (`/api/integrations`, `/api/integrations/[id]`, `/api/integrations/events/[id]`) check `hasPermission(user.role, "integrations", "view" | "edit")`.
  - Strictly limited to `SUPER_ADMIN`, `ADMIN`, and `OWNER`. All other roles receive HTTP 403 Forbidden.
- **Event Inspection**:
  - `GET /api/integrations/events/[id]` wraps returned payloads in `redactSensitiveData()`, ensuring administrators inspecting payload diagnostics do not see plain secrets or tokens.
- **Storage Limits**:
  - `IntegrationEvent` includes `retentionExpiresAt` set to 30 days to support bounded storage cleanup.

---

## 5. Automated Verification Results

### 5.1 Test Suite Execution
Executed all 11 test suites sequentially:
```bash
npx jest --runInBand
```
**Results:**
- **Test Suites:** 11 passed, 11 total.
- **Tests:** 125 passed, 125 total.
- **Snapshots:** 0 total.
- **Coverage of Phase 7B:**
  - `tests/phase7b_1_integrations_foundation.test.ts`: 15 passed.
  - `tests/phase7b_2_website_lead_integration.test.ts`: 13 passed.
  - `tests/phase7b_3_meta_lead_ads.test.ts`: 12 passed.

### 5.2 TypeScript & Build Verification
```bash
npx tsc --noEmit
# Output: Clean (0 errors)

npm run build
# Output: Compiled successfully in 6.1s (Turbopack)
# All 38 static and dynamic routes generated cleanly

npx prisma migrate status
# Output: Database schema is up to date! (0 pending migrations)
```

---

## 6. Pre-Live Production Readiness Checklist

Before connecting live Meta Lead Ads or exposing public form endpoints:

- [ ] **Environment Encryption Key**: Configure `INTEGRATION_ENCRYPTION_KEY` in production environment (64 hex characters, generated via `openssl rand -hex 32`).
- [ ] **Meta Developer App Live Mode**: Ensure Meta Business App is switched from Development to Live Mode.
- [ ] **Meta App Review Permissions**: Verify `leads_retrieval` and `pages_read_engagement` are approved for Advanced Access.
- [ ] **System User Token**: Ensure System User Access Token has no expiration date and is assigned Lead Access in Meta Business Suite.
- [ ] **HTTPS Enforced**: Ensure public domain has valid SSL/TLS certificates (Meta strictly rejects non-HTTPS webhook URLs).
- [ ] **Webhook Subscription**: Verify Webhook URL `https://<domain>/api/integrations/meta/webhook` and verify token in Meta App Dashboard, subscribing to the `leadgen` event on all target Pages.
- [ ] **Background Worker / Cron**: Implement a simple recurring cron job or scheduler invoking `detectStaleEvents` to retry recoverable failures automatically (resolves P7B-AUD-01).

---

## 7. Audit Conclusion

The Phase 7B Integration architecture achieves a **PASS WITH CONDITIONS** rating. Its cryptographic foundation, advisory locking mechanisms, non-destructive merging, and DNC protections provide robust security and data integrity. Addressing the background retry runner (P7B-AUD-01) satisfies all conditions for live production deployment.
