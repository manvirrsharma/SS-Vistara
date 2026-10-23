# EstateCore — Phase 7B.2 Website Lead-Form Integration Report

**Date:** October 23, 2026  
**Repository:** `D:\Apps\EstateCore`  
**Phase:** 7B.2 Website Lead-Form Integration  
**Status:** Complete & Fully Verified  

---

## 1. Executive Summary

Phase 7B.2 delivers a production-grade, secure ingestion pipeline for website lead-form submissions into EstateCore. 

Key capabilities delivered:
- **Dedicated Ingestion Endpoint (`POST /api/integrations/website/leads`)**: Server-side field scrubbing, payload size enforcement (128KB limit), rate-limiting per IP and per integration account, and defense-in-depth origin validation.
- **HMAC-SHA256 & API Key Authentication**: Support for both constant-time timing-safe HMAC-SHA256 signatures (`x-estatecore-signature`) and server-to-server API bearer/header credentials. Private signing secrets are never exposed in responses or client JavaScript.
- **Advisory-Locked Concurrency & Idempotency**: Concurrency safety using PostgreSQL transactional advisory locks (`pg_advisory_xact_lock`) on the normalized phone number, combined with idempotency key deduplication to prevent duplicate leads, duplicate contacts, and split records.
- **Non-Destructive Duplicate Merging**: Incoming leads from existing contacts append new inquiry notes and update requirements while strictly preserving existing lead ownership, qualification status, and funnel stage progression.
- **Strict Do Not Call (DNC) Protection**: Prevents outreach or auto-assignment if the contact is flagged on the DNC list.
- **Audit & Event Lifecycle**: Integration events are recorded with redacted sensitive data and transitioned from `PENDING` to `PROCESSED` or `FAILED` with retry classifications.

---

## 2. Architecture & Changed Files

| File | Type | Description |
|---|---|---|
| `src/lib/integrations/crypto.ts` | Modified | Added `generateHmacSignature` and constant-time `verifyHmacSignature` using `crypto.timingSafeEqual` |
| `src/lib/integrations/lifecycle.ts` | Modified | Added `getAccountDecryptedSecret` to decrypt stored secrets/environment references server-side |
| `src/lib/integrations/websiteIngestion.ts` | Created | Core ingestion engine: validation, normalization, advisory lock, duplicate detection, DNC protection, and auto-assignment |
| `src/app/api/integrations/website/leads/route.ts` | Created | Public ingress endpoint: rate-limiting, size-capping, auth verification, event lifecycle recording |
| `tests/phase7b_2_website_lead_integration.test.ts` | Created | 13 comprehensive unit and database-backed integration tests |
| `PHASE7B_2_WEBSITE_LEAD_INTEGRATION_REPORT.md` | Created | Technical architecture and client integration documentation |

---

## 3. Security Model & Ingestion Pipeline

### 3.1 Authentication & Signing Approach
Every inbound submission must identify an active `IntegrationAccount` via `x-estatecore-account-id` (or query param/body) and authenticate using one of two methods:
1. **HMAC-SHA256 Signature (Recommended for Server-Side Form Handlers)**:
   - Header: `x-estatecore-signature: sha256=<hex_digest>` (or raw hex).
   - Signature computed over raw UTF-8 request payload string using the integration account's secret key.
   - Verified via `crypto.timingSafeEqual` in `src/lib/integrations/crypto.ts` to defend against timing attacks.
2. **API Key / Bearer Token (For Trusted Backend Relays)**:
   - Header: `x-estatecore-api-key: <secret>` or `Authorization: Bearer <secret>`.

### 3.2 Field Scrubbing & Protection Against Field Injection
The ingestion pipeline explicitly rejects or ignores client-supplied internal CRM fields:
- Client cannot supply `stage`, `qualificationStatus`, `assignedToId`, `ownerId`, `role`, `createdById`, or `doNotCall` overrides.
- All leads are created with `stage: NEW_LEAD` and `qualificationStatus: UNQUALIFIED`.
- Contact inputs are normalized using `normalizePhone` (extracting Indian standard 10-digit mobile or clean international digits) and `normalizeEmail`.

### 3.3 Concurrency Control & Duplicate Handling
- **PostgreSQL Advisory Lock**: `SELECT pg_advisory_xact_lock(hashtext('lead_ingest:' || normalizedPhone))` serializes concurrent submissions for the same telephone number within the database transaction.
- **Duplicate Lead Policy**:
  - If a contact and active lead exist: The lead's existing assignment (`assignedToId`) and current `stage` are **strictly preserved**. A new timestamped note entry is appended to `lead.notes`, new project interest is linked, and a `NOTE_ADDED` activity is registered.
  - If a contact exists with `doNotCall = true`: The submission returns `outcome: "DNC_REJECTED"`. No lead is created, no staff is assigned, and an audit entry is logged.
  - If fresh contact: Created with `type: BUYER` and automatically assigned to the lowest active load eligible staff member via `getEligibleStaff()`.

---

## 4. Verification and Test Results

### 4.1 Automated Jest Test Suites
Ran all test suites in the repository:
```bash
npx jest
```
**Results:**
- **10 test suites passed out of 10** (100% pass rate).
- **113 tests passed out of 113** (0 failures).
- Phase 7B.2 test suite ([tests/phase7b_2_website_lead_integration.test.ts](file:///d:/Apps/EstateCore/tests/phase7b_2_website_lead_integration.test.ts)) validated:
  - Constant-time HMAC signature verification.
  - Safe secret decryption and ciphertext stripping from API views.
  - Rejection of disabled integration accounts (403).
  - Rejection of missing/invalid credentials (401).
  - Rejection of oversized payloads >128KB (413).
  - Defense-in-depth origin validation (403).
  - Rejection of missing name or invalid phone number (400).
  - Rejection of non-existent or inactive project attribution (400).
  - Neutralization of injected internal fields (`stage`, `role`, `ownerId`).
  - Stage and ownership preservation on duplicate contact inquiry (`LINKED_EXISTING`).
  - Strict Do Not Call rejection (`DNC_REJECTED`).
  - Idempotent repeated submission via idempotency key.
  - Parallel concurrent requests serialization via advisory locks.

### 4.2 TypeScript & Build Verification
```bash
npx tsc --noEmit     # Output: 0 errors
npm run build        # Output: Compiled cleanly with Turbopack, 37 routes generated
npx prisma migrate status  # Output: Database schema is up to date (0 pending migrations)
```

---

## 5. Client Integration Guide

### 5.1 Ingestion Endpoint Specifications
- **Method:** `POST`
- **Path:** `/api/integrations/website/leads`
- **Headers:**
  - `Content-Type: application/json`
  - `x-estatecore-account-id: <YOUR_INTEGRATION_ACCOUNT_UUID>`
  - `x-estatecore-signature: sha256=<HMAC_HEX_DIGEST>` *(Recommended)*  
    **OR** `x-estatecore-api-key: <INTEGRATION_SECRET>`
  - `x-idempotency-key: <UNIQUE_UUID_OR_FORM_SUBMISSION_ID>` *(Optional but recommended)*

### 5.2 Request Payload Schema
```json
{
  "name": "Rahul Sharma",
  "phone": "+91 98765 43210",
  "email": "rahul.sharma@example.com",
  "requirement": "Buy",
  "interestedType": "FLAT",
  "budgetMin": "75L",
  "budgetMax": "1.2Cr",
  "preferredLocation": "Whitefield, Bengaluru",
  "preferredConfig": "3BHK",
  "notes": "Looking for possession within 6 months.",
  "projectId": "optional-project-uuid",
  "projectCode": "PRJ-GVH",
  "campaignName": "Google Search - Q4",
  "sourceDetail": "Contact Us Page Form",
  "submissionId": "unique-client-form-id-12345"
}
```

### 5.3 Allowed & Sanitized Fields
| Field | Type | Description |
|---|---|---|
| `name` | String (Required) | Full name of the lead |
| `phone` | String (Required) | Mobile number (normalized to 10 digits in India or standard international) |
| `email` | String (Optional) | Valid email address format |
| `requirement` | String (Optional) | `Buy`, `Rent`, `Investment`, etc. Defaults to `Buy` |
| `interestedType` | String (Optional) | `FLAT`, `LAND`, `BUILDING`, or `RENTAL_PROPERTY` |
| `budgetMin` / `budgetMax` | String/Number (Optional) | Supports "50L", "1.5Cr", "7500000", etc. |
| `preferredLocation` | String (Optional) | Max 100 chars |
| `preferredConfig` | String (Optional) | `2BHK`, `3BHK`, `Villa`, etc. |
| `notes` | String (Optional) | Customer remarks |
| `projectId` / `projectCode` | String (Optional) | Attributes lead to an active project |
| `submissionId` | String (Optional) | Idempotency key |

*Internal fields such as `stage`, `ownerId`, `assignedToId`, `role`, or `doNotCall` are strictly ignored.*

### 5.4 Sample Server-Side Node.js Forwarding Code
> **IMPORTANT SECURITY NOTICE:** Never embed your integration secret in client-side HTML or browser JavaScript. Form submissions from browser visitors should post to your website's backend server (e.g., Next.js API route, Express, PHP, WordPress webhook), which signs and forwards the lead to EstateCore.

```javascript
const crypto = require("crypto");

async function forwardLeadToEstateCore(formData) {
  const accountId = process.env.ESTATECORE_ACCOUNT_ID;
  const secretKey = process.env.ESTATECORE_INTEGRATION_SECRET;
  const estateCoreUrl = "https://your-crm-domain.com/api/integrations/website/leads";

  const payload = JSON.stringify({
    name: formData.name,
    phone: formData.phone,
    email: formData.email,
    preferredConfig: formData.config,
    notes: formData.message,
    projectCode: formData.projectCode || "PRJ-001",
    submissionId: formData.submissionId || crypto.randomUUID(),
  });

  // Calculate HMAC-SHA256 signature
  const signature = crypto
    .createHmac("sha256", secretKey)
    .update(payload, "utf8")
    .digest("hex");

  const response = await fetch(estateCoreUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-estatecore-account-id": accountId,
      "x-estatecore-signature": `sha256=${signature}`,
    },
    body: payload,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(`EstateCore Ingestion Error: ${data.error}`);
  }
  return data;
}
```

### 5.5 Response Schema
- **Success (New Lead Created)**:
  ```json
  {
    "success": true,
    "eventId": "event-uuid",
    "outcome": "CREATED",
    "leadId": "lead-uuid",
    "contactId": "contact-uuid",
    "assignedTo": "Priya Singh",
    "message": "Lead created and assigned successfully."
  }
  ```
- **Success (Existing Contact Duplicate Merged)**:
  ```json
  {
    "success": true,
    "eventId": "event-uuid",
    "outcome": "LINKED_EXISTING",
    "leadId": "existing-lead-uuid",
    "contactId": "existing-contact-uuid",
    "assignedTo": "Amit Verma",
    "message": "Linked submission to existing lead without modifying ownership or stage."
  }
  ```
- **Success (Do Not Call Guard)**:
  ```json
  {
    "success": true,
    "outcome": "DNC_REJECTED",
    "leadId": null,
    "contactId": "contact-uuid",
    "message": "Contact is marked Do Not Call. Inbound lead was logged but rejected for outreach."
  }
  ```
- **Client Error (400)**:
  ```json
  {
    "error": "Validation failed: 'name' is required.",
    "eventId": "event-uuid",
    "retryable": false
  }
  ```

---

## 6. Remaining Risks & Phase 7B.3 Preparedness

1. **Client Backend Relay Requirement**:
   - Because browser-based client forms cannot safely hold secret keys without exposing them, clients must implement a backend proxy/relay or serverless function to forward submissions with HMAC signatures.
2. **Phase 7B.3 (Meta Lead Ads)**:
   - The underlying `IntegrationEvent` lifecycle, authenticated encryption, and phone advisory locking mechanisms are fully reusable for Meta webhook handling in Phase 7B.3.
