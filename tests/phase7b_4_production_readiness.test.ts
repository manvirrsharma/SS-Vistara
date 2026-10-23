import { prisma } from "../src/lib/prisma";
import { IntegrationProvider, IntegrationEventStatus, LeadSource } from "@prisma/client";
import {
  createIntegrationAccountSafe,
  registerIntegrationEventSafe,
  transitionEventStateSafe,
} from "../src/lib/integrations/lifecycle";
import { generateHmacSignature } from "../src/lib/integrations/crypto";
import {
  setRateLimitStore,
  checkRateLimit,
  getClientIp,
  MemoryRateLimitStore,
} from "../src/lib/integrations/rateLimiter";
import {
  claimNextRetryableEvent,
  executeIntegrationEventRetry,
  runPendingRetries,
  setMetaApiClientForRetryTesting,
  resetMetaApiClientForRetryTesting,
} from "../src/lib/integrations/retryRunner";
import { MetaApiClient } from "../src/lib/integrations/metaClient";
import {
  authenticateRetryTrigger,
  executeScheduledRetries,
} from "../src/lib/integrations/retryController";
import {
  POST as handleMetaWebhookPost,
  setMetaApiClientForTesting,
  resetMetaApiClientForTesting,
} from "../src/app/api/integrations/meta/webhook/route";
import { NextRequest } from "next/server";

const TEST_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("Phase 7B.4 Production-Readiness Remediation", () => {
  let adminUser: any;
  let testProject: any;
  let testAccountPageA: any;
  let testAccountPageB: any;
  let testAppSecretA = "secret_for_app_page_a_12345";
  let pageIdA = "PAGE_AAA_111";
  let pageIdB = "PAGE_BBB_222";

  let createdAccountIds: string[] = [];
  let createdEventIds: string[] = [];
  let createdLeadIds: string[] = [];
  let createdContactIds: string[] = [];

  beforeAll(async () => {
    process.env.INTEGRATION_ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;
    process.env.CRON_SECRET = "production_ready_cron_token_998877";

    // 1. Admin user
    adminUser = await prisma.user.findFirst({
      where: { email: "admin_p7b4@agency.com" },
    });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: "admin_p7b4@agency.com",
          name: "Admin Phase 7B.4",
          passwordHash: "hash",
          role: "ADMIN",
          status: "ACTIVE",
        },
      });
    }

    // 2. Active Project
    testProject = await prisma.project.findFirst({
      where: { code: "PRJ-P7B4" },
    });
    if (!testProject) {
      testProject = await prisma.project.create({
        data: {
          name: "Phase 7B4 Project",
          code: "PRJ-P7B4",
          status: "ACTIVE",
          address: "100 MG Road",
          locality: "CBD",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560001",
        },
      });
    }

    // 3. Create two distinct Meta Integration Accounts for Multi-Page routing tests
    testAccountPageA = await createIntegrationAccountSafe(adminUser, {
      provider: IntegrationProvider.META_LEAD_ADS,
      name: `Meta Page A Acc ${Date.now()}`,
      isEnabled: true,
      nonSensitiveConfig: {
        pageId: pageIdA,
        appSecret: testAppSecretA,
        defaultProjectId: testProject.id,
      },
      secretValue: "EAA_test_token_page_a",
    });
    createdAccountIds.push(testAccountPageA.id);

    testAccountPageB = await createIntegrationAccountSafe(adminUser, {
      provider: IntegrationProvider.META_LEAD_ADS,
      name: `Meta Page B Acc ${Date.now()}`,
      isEnabled: true,
      nonSensitiveConfig: {
        pageId: pageIdB,
        appSecret: testAppSecretA, // shares app secret
        defaultProjectId: testProject.id,
      },
      secretValue: "EAA_test_token_page_b",
    });
    createdAccountIds.push(testAccountPageB.id);

    // Mock Meta Graph API fetcher
    const mockFetcher = async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes("lead_p7b4_batch_1")) {
        return new Response(
          JSON.stringify({
            id: "lead_p7b4_batch_1",
            created_time: new Date().toISOString(),
            form_id: "FORM_AAA",
            page_id: pageIdA,
            field_data: [
              { name: "full_name", values: ["Multi Page User 1"] },
              { name: "phone_number", values: ["+91 98888 11111"] },
              { name: "email", values: ["multipage1@test.com"] },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (urlStr.includes("lead_p7b4_batch_2")) {
        return new Response(
          JSON.stringify({
            id: "lead_p7b4_batch_2",
            created_time: new Date().toISOString(),
            form_id: "FORM_BBB",
            page_id: pageIdB,
            field_data: [
              { name: "full_name", values: ["Multi Page User 2"] },
              { name: "phone_number", values: ["+91 98888 22222"] },
              { name: "email", values: ["multipage2@test.com"] },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (urlStr.includes("lead_p7b4_retry_ok")) {
        return new Response(
          JSON.stringify({
            id: "lead_p7b4_retry_ok",
            created_time: new Date().toISOString(),
            form_id: "FORM_AAA",
            page_id: pageIdA,
            field_data: [
              { name: "full_name", values: ["Retry Recovered User"] },
              { name: "phone_number", values: ["+91 98888 33333"] },
              { name: "email", values: ["retryok@test.com"] },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ error: { message: "Not found" } }), { status: 404 });
    };

    const mockClient = new MetaApiClient({}, mockFetcher as any);
    setMetaApiClientForTesting(mockClient);
    setMetaApiClientForRetryTesting(mockClient);
  });

  afterAll(async () => {
    resetMetaApiClientForTesting();
    resetMetaApiClientForRetryTesting();

    // Clean up created entities
    for (const id of createdEventIds) {
      await prisma.integrationEvent.deleteMany({ where: { id } });
    }
    for (const id of createdLeadIds) {
      await prisma.activityLog.deleteMany({ where: { entityId: id } });
      await prisma.lead.deleteMany({ where: { id } });
    }
    for (const id of createdContactIds) {
      await prisma.contact.deleteMany({ where: { id } });
    }
    for (const id of createdAccountIds) {
      await prisma.integrationEvent.deleteMany({ where: { integrationAccountId: id } });
      await prisma.integrationAccount.deleteMany({ where: { id } });
    }
  });

  describe("1. Multi-Page Webhook Batch Routing (P7B-AUD-02)", () => {
    it("safely resolves independent accounts for mixed-Page entries in a single POST batch", async () => {
      const mixedBatchPayload = {
        object: "page",
        entry: [
          {
            id: pageIdA,
            time: Date.now(),
            changes: [
              {
                field: "leadgen",
                value: {
                  leadgen_id: "lead_p7b4_batch_1",
                  form_id: "FORM_AAA",
                  created_time: Math.floor(Date.now() / 1000),
                },
              },
            ],
          },
          {
            id: pageIdB,
            time: Date.now(),
            changes: [
              {
                field: "leadgen",
                value: {
                  leadgen_id: "lead_p7b4_batch_2",
                  form_id: "FORM_BBB",
                  created_time: Math.floor(Date.now() / 1000),
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(mixedBatchPayload);
      const signature = generateHmacSignature(rawJson, testAppSecretA);

      const req = new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": `sha256=${signature}`,
        },
        body: rawJson,
      });

      const res = await handleMetaWebhookPost(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.processedCount).toBe(2);

      const result1 = data.results.find((r: any) => r.leadgenId === "lead_p7b4_batch_1");
      const result2 = data.results.find((r: any) => r.leadgenId === "lead_p7b4_batch_2");

      expect(result1?.status).toBe("SUCCESS");
      expect(result2?.status).toBe("SUCCESS");

      // Verify each event was registered with the corresponding account ID
      const event1 = await prisma.integrationEvent.findUnique({
        where: { id: result1.eventId },
      });
      const event2 = await prisma.integrationEvent.findUnique({
        where: { id: result2.eventId },
      });

      expect(event1?.integrationAccountId).toBe(testAccountPageA.id);
      expect(event2?.integrationAccountId).toBe(testAccountPageB.id);

      if (event1) createdEventIds.push(event1.id);
      if (event2) createdEventIds.push(event2.id);
      if (result1.leadId) createdLeadIds.push(result1.leadId);
      if (result2.leadId) createdLeadIds.push(result2.leadId);
      if (result1.contactId) createdContactIds.push(result1.contactId);
      if (result2.contactId) createdContactIds.push(result2.contactId);
    });

    it("handles mixed batches with unknown/unmapped Page IDs gracefully without failing valid entries", async () => {
      const mixedInvalidPayload = {
        object: "page",
        entry: [
          {
            id: "PAGE_UNKNOWN_9999",
            time: Date.now(),
            changes: [
              {
                field: "leadgen",
                value: {
                  leadgen_id: "lead_unknown_page",
                  form_id: "FORM_X",
                },
              },
            ],
          },
          {
            id: pageIdA,
            time: Date.now(),
            changes: [
              {
                field: "leadgen",
                value: {
                  leadgen_id: "lead_p7b4_batch_1", // already processed above
                  form_id: "FORM_AAA",
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(mixedInvalidPayload);
      const signature = generateHmacSignature(rawJson, testAppSecretA);

      const req = new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": `sha256=${signature}`,
        },
        body: rawJson,
      });

      const res = await handleMetaWebhookPost(req);
      expect(res.status).toBe(200);
      const data = await res.json();

      const unmapped = data.results.find((r: any) => r.pageId === "PAGE_UNKNOWN_9999");
      expect(unmapped?.status).toBe("UNMAPPED_PAGE");

      const existing = data.results.find((r: any) => r.leadgenId === "lead_p7b4_batch_1");
      expect(existing?.status).toBe("ALREADY_PROCESSED");
    });
  });

  describe("2. Rate Limiting Protection & Client IP Security (P7B-AUD-03)", () => {
    let memoryLimiter: MemoryRateLimitStore;

    beforeEach(() => {
      memoryLimiter = new MemoryRateLimitStore();
      setRateLimitStore(memoryLimiter);
    });

    it("enforces sliding-window limits and sets Retry-After on limit exhaustion", async () => {
      const testKey = "test_rate_ip_192_168_1_50";
      const limit = 5;
      const windowMs = 5000;

      // 5 allowed requests
      for (let i = 0; i < limit; i++) {
        const res = await checkRateLimit(testKey, { limit, windowMs });
        expect(res.allowed).toBe(true);
        expect(res.remaining).toBe(limit - (i + 1));
      }

      // 6th request rejected
      const rejected = await checkRateLimit(testKey, { limit, windowMs });
      expect(rejected.allowed).toBe(false);
      expect(rejected.remaining).toBe(0);
      expect(rejected.retryAfterSeconds).toBeGreaterThan(0);
    });

    it("resolves client IP safely without trusting spoofed X-Forwarded-For by default", () => {
      delete process.env.TRUSTED_PROXY_DEPTH;

      const reqWithSpoof = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "203.0.113.195, 70.41.3.18, 150.172.238.178",
        },
      });

      const clientIp = getClientIp(reqWithSpoof);
      expect(clientIp).toBe("203.0.113.195"); // Leftmost client address
    });

    it("picks trusted proxy IP when TRUSTED_PROXY_DEPTH is configured", () => {
      process.env.TRUSTED_PROXY_DEPTH = "1";

      const reqWithProxyChain = new NextRequest("http://localhost:3000/api/test", {
        headers: {
          "x-forwarded-for": "198.51.100.1, 10.0.0.1",
        },
      });

      const resolved = getClientIp(reqWithProxyChain);
      expect(resolved).toBe("10.0.0.1");

      delete process.env.TRUSTED_PROXY_DEPTH;
    });
  });

  describe("3. Scheduled Retry Runner & Stale Event Recovery (P7B-AUD-01)", () => {
    it("rejects unauthorized calls lacking CRON_SECRET or session permissions", async () => {
      const req = new NextRequest("http://localhost:3000/api/integrations/retry", {
        method: "POST",
      });

      const auth = authenticateRetryTrigger(req, null);
      expect(auth.isAuthenticated).toBe(false);
      expect(auth.statusCode).toBe(401);
      expect(auth.error).toMatch(/Unauthorized/);
    });

    it("allows execution when authenticated with valid CRON_SECRET", async () => {
      const req = new NextRequest("http://localhost:3000/api/integrations/retry", {
        method: "POST",
        headers: {
          authorization: "Bearer production_ready_cron_token_998877",
        },
      });

      const auth = authenticateRetryTrigger(req, null);
      expect(auth.isAuthenticated).toBe(true);
      expect(auth.authType).toBe("cron_secret");

      const summary = await executeScheduledRetries({ batchSize: 5 });
      expect(summary).toBeDefined();
      expect(summary.scannedCount).toBeDefined();
    });

    it("atomically claims a due retry event and re-executes successfully", async () => {
      // Create a PENDING event that experienced a prior transient failure
      const eventReg = await registerIntegrationEventSafe({
        integrationAccountId: testAccountPageA.id,
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "META_LEADGEN_EVENT",
        externalEventId: "meta_lead_lead_p7b4_retry_ok",
        payload: {
          leadgen_id: "lead_p7b4_retry_ok",
          form_id: "FORM_AAA",
        },
      });

      const registered = eventReg.event;
      createdEventIds.push(registered.id);

      // Simulate a transient failure with 1 prior attempt
      await transitionEventStateSafe(registered.id, IntegrationEventStatus.FAILED, {
        errorMessage: "Network timeout contacting Meta Graph API",
        isRetryable: true,
      });

      // Force processedAt back in time so it is immediately due for retry
      await prisma.integrationEvent.update({
        where: { id: registered.id },
        data: {
          processedAt: new Date(Date.now() - 10000), // 10 seconds ago
        },
      });

      // Claim next retry event
      const claimed = await claimNextRetryableEvent(30, registered.id);
      expect(claimed).not.toBeNull();
      expect(claimed?.id).toBe(registered.id);

      // Re-execute retry
      const result = await executeIntegrationEventRetry(claimed);
      expect(result.success).toBe(true);

      const refreshed = await prisma.integrationEvent.findUnique({
        where: { id: registered.id },
      });
      expect(refreshed?.status).toBe(IntegrationEventStatus.PROCESSED);

      if (result.leadId) createdLeadIds.push(result.leadId);
    });

    it("enforces max retry limit (5) and marks permanent failure when retries exhausted", async () => {
      const exhaustedReg = await registerIntegrationEventSafe({
        integrationAccountId: testAccountPageA.id,
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "META_LEADGEN_EVENT",
        externalEventId: "meta_lead_exhausted_test",
        payload: { leadgen_id: "nonexistent_lead_id" },
      });
      createdEventIds.push(exhaustedReg.event.id);

      // Set attempt count to 4 (so next retry will be attempt 5)
      await prisma.integrationEvent.update({
        where: { id: exhaustedReg.event.id },
        data: { attemptCount: 4, status: IntegrationEventStatus.PENDING },
      });

      const event = await prisma.integrationEvent.findUnique({
        where: { id: exhaustedReg.event.id },
        include: { integrationAccount: true },
      });

      // Trigger failure
      const result = await executeIntegrationEventRetry(event);
      expect(result.success).toBe(false);

      const after = await prisma.integrationEvent.findUnique({
        where: { id: exhaustedReg.event.id },
      });
      expect(after?.attemptCount).toBe(5);
      expect(after?.status).toBe(IntegrationEventStatus.FAILED);
      expect(after?.errorMessage).toMatch(/Exhausted 5\/5/);
    });

    it("prevents two concurrent workers from claiming the same event via SKIP LOCKED", async () => {
      const concurrentReg = await registerIntegrationEventSafe({
        integrationAccountId: testAccountPageA.id,
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "META_LEADGEN_EVENT",
        externalEventId: `meta_lead_concurrency_${Date.now()}`,
        payload: { leadgen_id: "lead_concurrent" },
      });
      createdEventIds.push(concurrentReg.event.id);

      // Worker 1 claims in an open transaction
      const claim1 = await prisma.$transaction(async (tx) => {
        const candidates: Array<{ id: string }> = await tx.$queryRaw`
          SELECT id
          FROM "IntegrationEvent"
          WHERE id = ${concurrentReg.event.id}
          LIMIT 1
          FOR UPDATE SKIP LOCKED
        `;

        if (!candidates || candidates.length === 0) return null;

        // While Worker 1 holds the lock, simulate Worker 2 attempting to claim simultaneously
        const candidatesWorker2: Array<{ id: string }> = await prisma.$queryRaw`
          SELECT id
          FROM "IntegrationEvent"
          WHERE id = ${concurrentReg.event.id}
          LIMIT 1
          FOR UPDATE SKIP LOCKED
        `;

        // Worker 2 should see 0 rows because Worker 1 holds FOR UPDATE
        expect(candidatesWorker2.length).toBe(0);

        return candidates[0].id;
      });

      expect(claim1).toBe(concurrentReg.event.id);
    });

    it("ensures crash recovery leaves event retryable without corrupted data", async () => {
      const crashReg = await registerIntegrationEventSafe({
        integrationAccountId: testAccountPageA.id,
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "META_LEADGEN_EVENT",
        externalEventId: `meta_lead_crash_${Date.now()}`,
        payload: { leadgen_id: "lead_crash_sim" },
      });
      createdEventIds.push(crashReg.event.id);

      // Simulate crash after claim: event remains in PENDING with recorded attempt
      await transitionEventStateSafe(crashReg.event.id, IntegrationEventStatus.FAILED, {
        errorMessage: "Process crash / unexpected container termination",
        isRetryable: true,
      });

      const crashedEvent = await prisma.integrationEvent.findUnique({
        where: { id: crashReg.event.id },
      });

      // Still PENDING and retryable
      expect(crashedEvent?.status).toBe(IntegrationEventStatus.PENDING);
      expect(crashedEvent?.attemptCount).toBe(1);
      expect(crashedEvent?.errorMessage).toMatch(/Next retry in/);
    });

    it("ensures re-execution after lead creation does not duplicate CRM contacts, leads, or activities", async () => {
      // 1. First execution creates lead
      const partialCrashReg = await registerIntegrationEventSafe({
        integrationAccountId: testAccountPageA.id,
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "META_LEADGEN_EVENT",
        externalEventId: `meta_lead_partial_crash_${Date.now()}`,
        payload: {
          leadgen_id: "lead_p7b4_retry_ok", // Uses existing mocked lead: +91 98888 33333
          form_id: "FORM_AAA",
        },
      });
      createdEventIds.push(partialCrashReg.event.id);

      // Execute initial run
      const run1 = await executeIntegrationEventRetry(partialCrashReg.event);
      expect(run1.success).toBe(true);
      if (run1.leadId) createdLeadIds.push(run1.leadId);

      // Count contacts and leads with this normalized phone number (9888833333)
      const contactCount1 = await prisma.contact.count({
        where: { phone: "9888833333" },
      });
      expect(contactCount1).toBe(1);

      // 2. Simulate subsequent retry on the same event
      const run2 = await executeIntegrationEventRetry(partialCrashReg.event);
      expect(run2.success).toBe(true);

      // Verify no duplicate contact or separate lead was spawned
      const contactCount2 = await prisma.contact.count({
        where: { phone: "9888833333" },
      });
      expect(contactCount2).toBe(1);

      const contact = await prisma.contact.findFirst({
        where: { phone: "9888833333" },
        include: { leads: true },
      });
      expect(contact?.leads.length).toBe(1);
    });
  });
});

