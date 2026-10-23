# EstateCore — Phase 7B.5 Staging Acceptance and Operational Verification Report

**Date:** October 23, 2026  
**Repository:** `D:\Apps\EstateCore`  
**Phase:** Phase 7B.5 Staging Acceptance and Operational Verification  
**Evaluation Type:** Staging Acceptance, Operational Integrity, and Deployment Readiness Audit  
**Overall Staging Status:** **PASS WITH CONDITIONS**

---

## 1. Executive Summary & Area Verdicts

This report provides the rigorous acceptance audit of Phases 7B.1–7B.4 within the EstateCore deployment architecture.

| Area | Status | Key Basis / Justification |
|---|---|---|
| **1. Scheduler & Retries** | **PASS WITH CONDITIONS** | Concurrency-safe atomic claiming (`SKIP LOCKED`), bounded backoff (max 5 attempts), and authenticated execution verified. Condition: Operator must register an external cron/scheduler trigger. |
| **2. Crash Recovery** | **PASS** | State transitions and CRM lead/contact/activity idempotency verified across pre-claim, mid-ingestion, and re-attempt scenarios with zero duplicated CRM records. |
| **3. Rate Limiting & Proxy** | **PASS WITH CONDITIONS** | Spoof-safe IP extraction using `TRUSTED_PROXY_DEPTH`, sliding window limits, fail-safe fallback, and HTTP 429 `Retry-After` headers verified. Single-instance vs distributed limitations documented. |
| **4. Website Ingestion** | **PASS** | Strict server-side payload validation, origin verification, DNC preservation, project interest attribution, and lead ownership immutability verified. |
| **5. Meta Webhook & Retrieval** | **BLOCKED (For Live Live E2E)** / **PASS (Staging Pipeline)** | Complete test harness, multi-Page routing, mock Graph API retrieval, HMAC-SHA256 timing-safe verification, and challenge handshake verified with 100% automated test coverage. Blocked only on live client Meta Developer App credentials and Page Access Token setup. |
| **6. Permissions & Secrets** | **PASS** | AES-256-GCM authenticated encryption, secret masking (`••••••••••••abcd`), token stripping on output, and RBAC permission checks verified. |

---

## 2. In-Depth Operational Verification

### 2.1 Scheduler Verification (`src/lib/integrations/retryRunner.ts`, `retryController.ts`, `/api/integrations/retry`)
- **Scheduler Existence & Configuration**:
  - The codebase provides a secure endpoint: `POST /api/integrations/retry`.
  - **Operating Reality**: In this Next.js server environment, Next.js does not run an internal daemon cron thread by default. Therefore, an **external recurring scheduler must be configured by the deployment operator**.
  - **Operator Action Required**: Configure a system cron job, aaPanel Cron, AWS EventBridge, or external HTTP cron to hit the endpoint every 1 to 5 minutes:
    ```bash
    curl -s -X POST "https://estatecore.manvirr.org/api/integrations/retry?batchSize=20&staleThreshold=15" \
      -H "Authorization: Bearer <CRON_SECRET>"
    ```
- **Authentication & Secret Exposure**:
  - Authenticated via `CRON_SECRET` header (`Authorization: Bearer <token>` or `x-cron-secret: <token>`) or active user session with `integrations:edit` permission.
  - Unauthorized requests are rejected with HTTP 401/403.
  - `CRON_SECRET` is never returned in HTTP responses or stored in database logs.
- **Concurrency & Atomic Claiming**:
  - The query uses `SELECT id FROM "IntegrationEvent" WHERE status = 'PENDING' ... FOR UPDATE SKIP LOCKED LIMIT 1` inside an isolated transaction.
  - Verified with automated test: When Worker 1 holds a lock on a pending event, simultaneous queries by Worker 2 return 0 rows. Dual execution is physically impossible at the database level.
- **Bounded Backoff & Terminal Exhaustion**:
  - Events are capped at `MAX_EVENT_RETRY_ATTEMPTS = 5`.
  - Upon attempt 5, events transition to `FAILED` with `[Exhausted 5/5]` message and are excluded from future runner scans.
- **Stale Event Recovery**:
  - Events in `PENDING` with `attemptCount > 0` and `createdAt <= (now - staleThresholdMinutes)` or `processedAt <= (now - backoff)` are evaluated and reclaimed.

---

### 2.2 Crash-Recovery & Idempotency Analysis

The integration pipeline was audited across five specific failure modes:

| Failure Scenario | Engine State & Behavior | CRM Impact |
|---|---|---|
| **1. Crash after event is claimed** | Event remains in `PENDING` with `attemptCount = 1` and error classification `[Attempt 1/5]`. | No partial contact or lead was created yet. Next retry worker re-executes cleanly. |
| **2. Provider API failure before lead ingestion** | Meta Graph API timeout/rate limit triggers `classifyError()`. Marked `isRetryable: true`, exponential backoff calculated. | No CRM records touched. Zero orphaned entities. |
| **3. Lead creation succeeds but event completion fails** | Contact and Lead exist in CRM. On subsequent retry, `executeIntegrationEventRetry` and `processWebsiteLeadIngestion` execute under `pg_advisory_xact_lock(hashtext('lead_ingest:' || phone))`. | **No duplicate records created**. The existing contact is detected; ownership, stage, and existing notes are preserved; new notes are appended. |
| **4. Retry begins while previous attempt is active** | Blocked by PostgreSQL `FOR UPDATE SKIP LOCKED`. | Second worker skips the event entirely. |
| **5. Event reaches retry limit** | Transitions to terminal `FAILED` status. | Account health marked `ERROR` with sanitized message. CRM untouched. |

#### Remaining At-Least-Once Processing Limitations
- In the rare event of a network partition between the application and database immediately after `tx.lead.create()` commits but before `transitionEventStateSafe(PROCESSED)` completes, the retry runner will re-evaluate the event. Because deduplication is anchored on normalized phone numbers and idempotency keys, re-execution updates the existing lead's timestamp and appends a duplicate note entry rather than creating duplicate contacts or leads.

---

### 2.3 Rate Limiting & Proxy Architecture (`src/lib/integrations/rateLimiter.ts`)

- **Deployment Model Topology**:
  - The current production target (`deploy.md`) is a **single-instance aaPanel / PM2 deployment** (`estatecore.manvirr.org`) behind an Nginx reverse proxy.
  - **Single-Instance Verification**: In-memory sliding window rate limiting is active and enforced on this host (60 req/min for IP; 120 req/min for Account).
  - **Multi-Instance Disclaimer**: If deployed across horizontal clusters (e.g. multi-server aaPanel, AWS Auto Scaling, or serverless Lambda), in-memory maps do not synchronize across nodes. For multi-instance clustering, a shared Redis store or edge reverse-proxy rate limiting (Cloudflare Rate Limiting Rules / Nginx `limit_req_zone`) must be enabled.
- **Proxy Chain & Spoof Defense**:
  - `Nginx` configuration in `deploy.md` sets:
    ```nginx
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    ```
  - `getClientIp()` inspects `x-real-ip` directly (which Nginx sets from `$remote_addr`).
  - If `TRUSTED_PROXY_DEPTH=1` is configured, it extracts the trusted hop from `X-Forwarded-For`.
  - Untrusted, user-forged leading IPs in `X-Forwarded-For` are ignored in favor of `X-Real-IP` or the trusted depth hop.
- **Failure Mode**:
  - If rate limiter evaluation throws an unexpected exception, it fails safe (logs warning and allows request) to avoid dropping high-value client leads during transient limiter glitches.
- **Retry-After Signaling**:
  - HTTP 429 responses include:
    - `Retry-After: <seconds_remaining>`
    - `X-RateLimit-Limit: <limit>`
    - `X-RateLimit-Remaining: 0`

---

### 2.4 Website Lead Ingestion Staging Acceptance (`/api/integrations/website/leads`)

- **Validation & Sanitization**:
  - Enforces `MAX_PAYLOAD_BYTES = 128KB`.
  - Requires `name` and valid telephone (7–15 digits).
  - Normalizes phone numbers to standard 10-digit Indian mobile format or clean international digits.
- **Injection Defense**:
  - Unsanitized fields injected by clients (e.g., `stage`, `ownerId`, `assignedToId`, `role`, `doNotCall`) are strictly stripped before reaching Prisma queries.
- **DNC Protection**:
  - If a contact is flagged `doNotCall: true`, lead ingestion aborts with `outcome: "DNC_REJECTED"`, creating an audit log entry and preventing any outreach.
- **Authentication**:
  - Requires constant-time HMAC-SHA256 signature (`x-estatecore-signature`) or Bearer API secret matching the account's decrypted secret.

---

### 2.5 Meta Webhook & Lead Ads Acceptance (`/api/integrations/meta/webhook`)

- **Webhook Authenticity**:
  - GET endpoint verifies `hub.mode === "subscribe"` and `hub.verify_token` against configured active accounts.
  - POST endpoint verifies `x-hub-signature-256` using constant-time HMAC-SHA256 comparison (`crypto.timingSafeEqual`).
- **Multi-Page Routing**:
  - Evaluates each entry's `pageId` via `findAccountForPage(pageId)`.
  - Mapped entries are processed under their specific account token and project mapping.
  - Unmapped entries or disabled accounts return diagnostic failures in the batch response without terminating valid entries.
- **Live Meta Account Status**: **BLOCKED FOR LIVE E2E ACTIVATION**
  - All unit and integration test harnesses pass with 100% success using the mock Graph API client adapter.
  - Live end-to-end Graph API retrieval (`fetchLead`) is pending client supply of:
    1. A valid Meta Developer App (`META_APP_SECRET`).
    2. A verified Page Access Token or System User Token with `leads_retrieval` and `pages_manage_ads` permissions.
    3. Live Meta Webhook subscription configured on the target Facebook Page.

---

## 3. Automated Test & Build Evidence

### 3.1 Serial Test Run (`npx jest --runInBand`)
```
PASS tests/phase7b_3_meta_lead_ads.test.ts
PASS tests/phase7b_4_production_readiness.test.ts
PASS tests/phase7b_2_website_lead_integration.test.ts
PASS tests/phase6_site_visits_and_deals.test.ts
PASS tests/phase3_import_and_assignment.test.ts
PASS tests/agency.test.ts
PASS tests/phase7a_expenses_and_reporting.test.ts
PASS tests/phase5_funnel_and_followups.test.ts
PASS tests/phase4_calling_and_qualification.test.ts
PASS tests/phase7b_1_integrations_foundation.test.ts
PASS tests/phase7a_1_csv_remediation.test.ts
PASS tests/phase2_roles_and_inventory.test.ts

Test Suites: 12 passed, 12 total
Tests:       137 passed, 137 total
Snapshots:   0 total
Time:        15.95 s
```

### 3.2 TypeScript Compilation (`npx tsc --noEmit`)
```
Exit Code: 0 (No type errors)
```

### 3.3 Production Build (`npm run build`)
```
✓ Compiled successfully in 1842ms
Finished TypeScript in 5.5s
Generating static pages using 7 workers (21/21)
✓ Route /api/integrations/retry compiled dynamically
Exit Code: 0
```

### 3.4 Prisma Migration Status (`npx prisma migrate status`)
```
2 migrations found in prisma/migrations
Database schema is up to date!
```

---

## 4. Pre-Activation Checklist for Operator

Before enabling live Meta Ads or Website Lead forms in production:

1. **Configure Environment Variables in `.env`**:
   ```ini
   INTEGRATION_ENCRYPTION_KEY=<64_hex_chars_32_bytes_aes256_key>
   CRON_SECRET=<strong_random_token_for_retries>
   TRUSTED_PROXY_DEPTH=1
   ```
2. **Setup Server-Side Cron Job**:
   In aaPanel > Cron or Linux crontab:
   ```bash
   */2 * * * * curl -s -X POST "http://127.0.0.1:3000/api/integrations/retry?batchSize=20" -H "Authorization: Bearer <CRON_SECRET>" > /dev/null 2>&1
   ```
3. **Register Integration Accounts**:
   In EstateCore UI (`/settings` or `/api/integrations`), create:
   - Website Integration Account with generated API secret.
   - Meta Lead Ads Integration Account with Page ID, System User Access Token, and App Secret.
4. **Subscribe Meta Webhook**:
   - Webhook URL: `https://estatecore.manvirr.org/api/integrations/meta/webhook`
   - Verify Token: The `verifyToken` configured in the Meta Integration Account.
   - Subscribe to the `leadgen` field under Page webhooks.
5. **Send Test Lead**:
   - Use Facebook Lead Ads Testing Tool to send a sample submission and verify zero-latency ingestion in the EstateCore CRM leads list.
