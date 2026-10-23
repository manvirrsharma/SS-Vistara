# EstateCore — Phase 7B.3 Meta Lead Ads Integration Report

**Date:** October 23, 2026  
**Repository:** `D:\Apps\EstateCore`  
**Phase:** 7B.3 Meta Lead Ads Ingestion Integration  
**Status:** Complete & Verified  

---

## 1. Executive Summary

Phase 7B.3 completes the inbound marketing automation pipeline by implementing real-time, verified ingestion of leads from **Meta Lead Ads (Facebook & Instagram)** into EstateCore. 

The implementation reuses the integration security foundation (Phase 7B.1) and shared lead ingestion pipeline (Phase 7B.2) without schema resets, data deletion, or external queue dependencies:
- **Challenge Verification Flow (`GET /api/integrations/meta/webhook`)**: Supports Meta's standard webhook verification challenge (`hub.mode`, `hub.challenge`, `hub.verify_token`).
- **Cryptographic Signature Verification (`POST /api/integrations/meta/webhook`)**: Verifies `X-Hub-Signature-256` HMAC-SHA256 headers using the configured Meta App Secret in constant time (`crypto.timingSafeEqual`) to reject spoofed, tampered, or unauthenticated webhook events.
- **Server-Side Meta Graph API Adapter (`src/lib/integrations/metaClient.ts`)**: Retrieves the full lead object from Meta using encrypted Page/System User access tokens. Reusable adapter structure supports App Secret Proof and mock injection for testing.
- **Normalization & Mapping**: Normalizes standard Meta form fields (`full_name`, `phone_number`, `email`, `configuration`, `budget`, etc.) into EstateCore lead and contact attributes, extracting budget ranges into numeric `budgetMin` and `budgetMax`.
- **Project Mapping Hierarchy**: Resolves project attribution via `formProjectMap[formId]`, then `pageProjectMap[pageId]`, then account-level default project ID.
- **Advisory-Locked Concurrency & Idempotency**: Meta `leadgen_id` deduplication prevents replayed webhook notifications from creating duplicate leads. Concurrency locking on normalized phone numbers prevents split contacts.
- **Non-Destructive Lead Updates & DNC Protection**: Existing lead ownership, funnel stage, and notes are preserved. Do Not Call contacts are guarded against outreach.

---

## 2. Architecture & Changed Files

| File | Type | Description |
|---|---|---|
| `src/lib/integrations/metaClient.ts` | Created | Meta Graph API client adapter (`fetchLead`), rate-limit and error classification, and lead field normalizer |
| `src/app/api/integrations/meta/webhook/route.ts` | Created | Webhook endpoint supporting GET challenge verification and POST signed webhook handling |
| `src/lib/integrations/websiteIngestion.ts` | Modified | Generalized shared ingestion pipeline to accept `LeadSource.META_ADS` and custom source attribution details |
| `src/lib/integrations/lifecycle.ts` | Modified | Updated error classifier (`classifyError`) to recognize expired tokens (`META_AUTH_EXPIRED`) and permission errors as non-retryable |
| `tests/phase7b_3_meta_lead_ads.test.ts` | Created | 12 comprehensive unit and integration tests covering challenges, signatures, normalization, project mapping, idempotency, and error classification |
| `PHASE7B_3_META_LEAD_ADS_REPORT.md` | Created | Architectural deliverable and Meta App setup guide |

---

## 3. Webhook Receiver & Security Model

### 3.1 Verification Handshake (`GET /api/integrations/meta/webhook`)
When subscribing the webhook URL in the Meta App Dashboard, Meta sends a GET request:
- `hub.mode=subscribe`
- `hub.challenge=<random_string>`
- `hub.verify_token=<configured_verify_token>`

EstateCore validates the token against the active `META_LEAD_ADS` integration account and responds with the raw `hub.challenge` string and HTTP 200.

### 3.2 Webhook Signature & Tamper Defense (`POST /api/integrations/meta/webhook`)
1. Meta sends `X-Hub-Signature-256: sha256=<hex_digest>`.
2. Raw request body bytes are read and checked against the 256KB payload size limit.
3. Signature is computed using HMAC-SHA256 with the account's configured Meta App Secret.
4. Constant-time verification (`verifyHmacSignature`) prevents timing attacks. Tampered payloads or mismatched secrets return HTTP 401 Unauthorized.

### 3.3 Provider Lead Details Retrieval
In compliance with security best practices, Meta webhook bodies only contain identifiers (`leadgen_id`, `form_id`, `page_id`). EstateCore uses server-side credentials to securely retrieve the actual lead payload from Meta Graph API (`/v21.0/{leadgen_id}`) using an authenticated token and optional `appsecret_proof`. Access tokens and app secrets are never exposed in event payloads, logs, or API responses.

---

## 4. Verification and Test Results

### 4.1 Automated Jest Test Suites
Ran all test suites in the repository:
```bash
npx jest --runInBand
```
**Results:**
- **11 test suites passed out of 11** (100% pass rate).
- **125 tests passed out of 125** (0 failures).
- Phase 7B.3 test suite ([tests/phase7b_3_meta_lead_ads.test.ts](file:///d:/Apps/EstateCore/tests/phase7b_3_meta_lead_ads.test.ts)) validated:
  - Challenge verification (`hub.mode`, `hub.challenge`, `hub.verify_token`).
  - Rejection of invalid verify tokens and non-subscribe modes.
  - Rejection of missing or invalid `X-Hub-Signature-256` headers.
  - Rejection of tampered payloads.
  - Field normalization (`full_name`, `phone_number`, `configuration`, budget ranges like `80L - 1.5Cr`).
  - Project attribution mapping via form-to-project configuration.
  - Idempotent deduplication using Meta `leadgen_id`.
  - Preservation of existing lead stage and ownership when contact re-submits via Meta.
  - Retry classification: transient timeouts and rate limits classified as retryable; expired access tokens classified as non-retryable.

### 4.2 TypeScript & Build Diagnostics
```bash
npx tsc --noEmit           # Output: 0 errors
npm run build              # Output: Turbopack compiled 38 routes successfully
npx prisma migrate status  # Output: Database schema is up to date (0 pending migrations)
```

---

## 5. Meta App & Production Setup Guide

### 5.1 Meta Developer App Requirements
To receive live leads from Facebook / Instagram:
1. **Create/Use a Meta Business App** at [developers.facebook.com](https://developers.facebook.com).
2. **Add Products**: Add the **Webhooks** product and the **Facebook Login for Business** product.
3. **Required Permissions**:
   - `leads_retrieval` (to read lead field data via Graph API).
   - `pages_show_list` and `pages_read_engagement` (to read Page assets).
   - `pages_manage_ads` (or Page advertiser/admin role).
4. **Generate a Long-Lived System User Access Token**:
   - In Meta Business Suite $\rightarrow$ Business Settings $\rightarrow$ System Users.
   - Create a System User, assign Page assets with Lead Access permissions.
   - Generate an access token with `leads_retrieval` and `pages_manage_metadata`.

### 5.2 Configure Webhook Subscription in Meta App Dashboard
1. Go to **Webhooks** $\rightarrow$ Select **Page** from the dropdown.
2. Click **Subscribe to this object**.
3. **Callback URL:** `https://your-crm-domain.com/api/integrations/meta/webhook`
4. **Verify Token:** Set to the token configured in your EstateCore Meta integration account.
5. Under Page subscription fields, subscribe to **`leadgen`**.
6. Under **App Review**, submit `leads_retrieval` for Standard or Advanced access before taking app to Live Mode.

### 5.3 Administrative Configuration in EstateCore
Configure via `POST /api/integrations` or administrative settings UI:
```json
{
  "provider": "META_LEAD_ADS",
  "name": "Main Meta Lead Ads Account",
  "isEnabled": true,
  "nonSensitiveConfig": {
    "pageId": "123456789012345",
    "verifyToken": "choose_a_strong_random_verify_token",
    "appSecret": "YOUR_META_APP_SECRET",
    "defaultProjectId": "optional-default-project-uuid",
    "formProjectMap": {
      "987654321098765": "project-uuid-for-phase-1-flats",
      "112233445566778": "project-uuid-for-luxury-villas"
    }
  },
  "secretValue": "EAAB...YOUR_SYSTEM_USER_ACCESS_TOKEN"
}
```

*Note: The `secretValue` (System User Access Token) is encrypted using AES-256-GCM via `INTEGRATION_ENCRYPTION_KEY` and never exposed to the client or returned in API responses.*

---

## 6. Project Attribution Rules & Conflict Resolution

When a `leadgen` event is received:
1. **Form-Specific Mapping**: If `formProjectMap[formId]` is configured with an active EstateCore project ID, the lead is attributed to that project.
2. **Page-Specific Mapping**: If no form mapping matches, `pageProjectMap[pageId]` is checked.
3. **Account Default Project**: If neither matches, `defaultProjectId` on the integration account is used.
4. **No Project**: If no project is mapped, the lead is created as a general agency buyer lead without project interest linking.

---

## 7. Conclusion

Phase 7B.3 completes the entire Phase 7B integration milestone (Foundation, Website Forms, and Meta Lead Ads). The implementation is fully verified, concurrency-safe, cryptographically authenticated, and ready for production deployment upon client provisioning of Meta developer credentials.
