import { prisma } from "../src/lib/prisma";
import { IntegrationProvider, IntegrationEventStatus, LeadSource } from "@prisma/client";
import {
  createIntegrationAccountSafe,
  getAccountDecryptedSecret,
} from "../src/lib/integrations/lifecycle";
import {
  generateHmacSignature,
  verifyHmacSignature,
} from "../src/lib/integrations/crypto";
import {
  MetaApiClient,
  normalizeMetaLeadFields,
  MetaLeadData,
} from "../src/lib/integrations/metaClient";
import {
  GET as handleMetaWebhookGet,
  POST as handleMetaWebhookPost,
  setMetaApiClientForTesting,
  resetMetaApiClientForTesting,
} from "../src/app/api/integrations/meta/webhook/route";
import { NextRequest } from "next/server";

const TEST_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("Phase 7B.3: Meta Lead Ads Integration Pipeline", () => {
  let adminUser: any;
  let testProject: any;
  let testAccount: any;
  let testAppSecret = "mock_meta_app_secret_123456789";
  let testVerifyToken = "mock_meta_verify_token_xyz987";
  let testPageId = "PAGE_100200300";
  let testFormId = "FORM_9988776655";

  let createdAccountIds: string[] = [];
  let createdEventIds: string[] = [];
  let createdLeadIds: string[] = [];
  let createdContactIds: string[] = [];

  // Mock Graph API leads repository
  let mockGraphLeads = new Map<string, MetaLeadData>();

  beforeAll(async () => {
    process.env.INTEGRATION_ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;

    // 1. Admin user
    adminUser = await prisma.user.findFirst({
      where: { email: "admin_p7b3@agency.com" },
    });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: "admin_p7b3@agency.com",
          name: "Admin Phase 7B.3",
          passwordHash: "hash",
          role: "ADMIN",
          status: "ACTIVE",
        },
      });
    }

    // 2. Active Project for attribution
    testProject = await prisma.project.findFirst({
      where: { code: "PRJ-META-7B3" },
    });
    if (!testProject) {
      testProject = await prisma.project.create({
        data: {
          name: "Meta Lead Ads Showcase Project",
          code: "PRJ-META-7B3",
          status: "ACTIVE",
          address: "100 Outer Ring Road",
          locality: "Bellandur",
          city: "Bengaluru",
          state: "Karnataka",
        },
      });
    }

    // 3. Create META_LEAD_ADS integration account
    testAccount = await createIntegrationAccountSafe(adminUser, {
      provider: IntegrationProvider.META_LEAD_ADS,
      name: `Meta Lead Ads Account ${Date.now()}`,
      isEnabled: true,
      nonSensitiveConfig: {
        pageId: testPageId,
        verifyToken: testVerifyToken,
        appSecret: testAppSecret,
        formProjectMap: {
          [testFormId]: testProject.id,
        },
        defaultProjectId: testProject.id,
      },
      secretValue: "EAA_mock_system_user_access_token_123",
    });
    createdAccountIds.push(testAccount.id);

    // 4. Set up custom mock MetaApiClient
    const mockClient = new MetaApiClient({}, async (url: string | URL | Request) => {
      const urlStr = url.toString();
      const match = urlStr.match(/graph\.facebook\.com\/v\d+\.\d+\/([a-zA-Z0-9_-]+)/);
      const leadId = match ? match[1] : null;

      if (!leadId) {
        return new Response(JSON.stringify({ error: { message: "Invalid URL", code: 100 } }), {
          status: 400,
        });
      }

      // Special simulated error lead IDs
      if (leadId === "LEAD_TIMEOUT") {
        throw new Error("Meta Graph API network error: Connection timeout");
      }
      if (leadId === "LEAD_RATE_LIMIT") {
        return new Response(
          JSON.stringify({ error: { message: "Rate limit reached", code: 613 } }),
          { status: 429 }
        );
      }
      if (leadId === "LEAD_EXPIRED_TOKEN") {
        return new Response(
          JSON.stringify({ error: { message: "Session expired", code: 190, error_subcode: 463 } }),
          { status: 401 }
        );
      }
      if (leadId === "LEAD_NOT_FOUND") {
        return new Response(
          JSON.stringify({ error: { message: "Lead not found", code: 100 } }),
          { status: 404 }
        );
      }

      const leadData = mockGraphLeads.get(leadId);
      if (!leadData) {
        return new Response(
          JSON.stringify({ error: { message: "Unsupported get request", code: 100 } }),
          { status: 404 }
        );
      }

      return new Response(JSON.stringify(leadData), { status: 200 });
    });

    setMetaApiClientForTesting(mockClient);
  });

  afterAll(async () => {
    resetMetaApiClientForTesting();

    // Clean leads and activities
    if (createdLeadIds.length > 0) {
      await prisma.activity.deleteMany({ where: { leadId: { in: createdLeadIds } } });
      await prisma.leadStageHistory.deleteMany({ where: { leadId: { in: createdLeadIds } } });
      await prisma.leadAssignmentHistory.deleteMany({ where: { leadId: { in: createdLeadIds } } });
      await prisma.leadProjectInterest.deleteMany({ where: { leadId: { in: createdLeadIds } } });
      await prisma.lead.deleteMany({ where: { id: { in: createdLeadIds } } });
    }

    if (createdContactIds.length > 0) {
      await prisma.contact.deleteMany({ where: { id: { in: createdContactIds } } });
    }

    if (createdEventIds.length > 0) {
      await prisma.integrationEvent.deleteMany({ where: { id: { in: createdEventIds } } });
    }

    if (createdAccountIds.length > 0) {
      await prisma.integrationAccount.deleteMany({ where: { id: { in: createdAccountIds } } });
    }

    if (testProject) {
      await prisma.project.deleteMany({ where: { id: testProject.id } });
    }

    await prisma.user.deleteMany({ where: { email: "admin_p7b3@agency.com" } });
  });

  describe("1. Meta Webhook Verification (Challenge Flow)", () => {
    it("should respond with challenge text when mode and verify_token match", async () => {
      const challengeCode = "test_challenge_code_123456";
      const url = `http://localhost:3000/api/integrations/meta/webhook?hub.mode=subscribe&hub.challenge=${challengeCode}&hub.verify_token=${testVerifyToken}`;

      const req = new NextRequest(url, { method: "GET" });
      const res = await handleMetaWebhookGet(req);
      const bodyText = await res.text();

      expect(res.status).toBe(200);
      expect(bodyText).toBe(challengeCode);
    });

    it("should reject verification when verify_token does not match", async () => {
      const url = `http://localhost:3000/api/integrations/meta/webhook?hub.mode=subscribe&hub.challenge=test123&hub.verify_token=wrong_token`;

      const req = new NextRequest(url, { method: "GET" });
      const res = await handleMetaWebhookGet(req);

      expect(res.status).toBe(403);
      expect(await res.text()).toMatch(/Forbidden/i);
    });

    it("should reject verification when hub.mode is not subscribe", async () => {
      const url = `http://localhost:3000/api/integrations/meta/webhook?hub.mode=publish&hub.challenge=test123&hub.verify_token=${testVerifyToken}`;

      const req = new NextRequest(url, { method: "GET" });
      const res = await handleMetaWebhookGet(req);

      expect(res.status).toBe(403);
    });
  });

  describe("2. Webhook Signature Verification & Payload Tampering", () => {
    it("should reject webhook request when X-Hub-Signature-256 header is missing", async () => {
      const payload = JSON.stringify({ object: "page", entry: [] });
      const req = new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: payload,
      });

      const res = await handleMetaWebhookPost(req);
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.error).toMatch(/Missing x-hub-signature-256/i);
    });

    it("should reject webhook request when signature is invalid or computed with wrong secret", async () => {
      const payload = JSON.stringify({
        object: "page",
        entry: [{ id: testPageId, changes: [] }],
      });
      const badSig = generateHmacSignature(payload, "wrong_app_secret");

      const req = new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": `sha256=${badSig}`,
        },
        body: payload,
      });

      const res = await handleMetaWebhookPost(req);
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.error).toMatch(/Invalid x-hub-signature-256/i);
    });

    it("should reject tampered payload even if valid signature was provided for original payload", async () => {
      const originalPayload = JSON.stringify({
        object: "page",
        entry: [{ id: testPageId, time: 12345 }],
      });
      const validSig = generateHmacSignature(originalPayload, testAppSecret);
      const tamperedPayload = JSON.stringify({
        object: "page",
        entry: [{ id: testPageId, time: 99999 }],
      });

      const req = new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": `sha256=${validSig}`,
        },
        body: tamperedPayload,
      });

      const res = await handleMetaWebhookPost(req);
      expect(res.status).toBe(401);
    });
  });

  describe("3. Lead Ads Ingestion & Meta Field Mapping", () => {
    it("should normalize Meta lead fields correctly and extract budget range", () => {
      const rawLead: MetaLeadData = {
        id: "LEAD_NORM_1",
        created_time: "2026-10-23T04:00:00+0000",
        form_id: testFormId,
        page_id: testPageId,
        campaign_name: "Meta Diwali Campaign 2026",
        field_data: [
          { name: "full_name", values: ["Vikramaditya Rao"] },
          { name: "phone_number", values: ["+91 98860 12345"] },
          { name: "email", values: ["vikram@example.com"] },
          { name: "configuration", values: ["3BHK"] },
          { name: "budget", values: ["80L - 1.5Cr"] },
          { name: "preferred_possession", values: ["Ready to Move"] },
        ],
      };

      const normalized = normalizeMetaLeadFields(rawLead);
      expect(normalized.name).toBe("Vikramaditya Rao");
      expect(normalized.phone).toBe("+91 98860 12345");
      expect(normalized.email).toBe("vikram@example.com");
      expect(normalized.preferredConfig).toBe("3BHK");
      expect(normalized.budgetMin).toBe(8000000); // 80L
      expect(normalized.budgetMax).toBe(15000000); // 1.5Cr
      expect(normalized.notes).toContain("preferred_possession: Ready to Move");
    });

    it("should successfully ingest valid Meta Lead Ads webhook and map to project", async () => {
      const leadId = `LEAD_VALID_${Date.now()}`;
      mockGraphLeads.set(leadId, {
        id: leadId,
        created_time: new Date().toISOString(),
        form_id: testFormId,
        page_id: testPageId,
        campaign_name: "FB Bangalore Q4",
        field_data: [
          { name: "full_name", values: ["Ananya Sen"] },
          { name: "phone_number", values: ["9876599001"] },
          { name: "email", values: ["ananya@example.com"] },
          { name: "configuration", values: ["2BHK"] },
          { name: "price_range", values: ["65L"] },
        ],
      });

      const webhookBody = JSON.stringify({
        object: "page",
        entry: [
          {
            id: testPageId,
            time: Math.floor(Date.now() / 1000),
            changes: [
              {
                field: "leadgen",
                value: {
                  leadgen_id: leadId,
                  form_id: testFormId,
                  page_id: testPageId,
                  created_time: Math.floor(Date.now() / 1000),
                },
              },
            ],
          },
        ],
      });

      const sig = generateHmacSignature(webhookBody, testAppSecret);
      const req = new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": `sha256=${sig}`,
        },
        body: webhookBody,
      });

      const res = await handleMetaWebhookPost(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.results[0].status).toBe("SUCCESS");
      expect(json.results[0].outcome).toBe("CREATED");

      const createdLeadId = json.results[0].leadId;
      createdLeadIds.push(createdLeadId);
      createdContactIds.push(json.results[0].contactId);
      createdEventIds.push(json.results[0].eventId);

      // Verify DB Lead record
      const lead = await prisma.lead.findUnique({
        where: { id: createdLeadId },
        include: { projectInterests: true, contact: true },
      });

      expect(lead).toBeDefined();
      expect(lead?.source).toBe(LeadSource.META_ADS);
      expect(lead?.sourceDetail).toContain(`Meta Form: ${testFormId}`);
      expect(lead?.contact.name).toBe("Ananya Sen");
      expect(lead?.contact.phone).toBe("9876599001");
      expect(lead?.budgetMax?.toNumber()).toBe(6500000);
      expect(lead?.projectInterests[0]?.projectId).toBe(testProject.id);
    });
  });

  describe("4. Deduplication & Idempotency", () => {
    it("should handle duplicate webhook deliveries idempotently without creating duplicate leads", async () => {
      const leadId = `LEAD_IDEMP_${Date.now()}`;
      mockGraphLeads.set(leadId, {
        id: leadId,
        created_time: new Date().toISOString(),
        form_id: testFormId,
        page_id: testPageId,
        campaign_name: "Meta Retargeting",
        field_data: [
          { name: "full_name", values: ["Idempotent Lead"] },
          { name: "phone_number", values: ["9876599002"] },
        ],
      });

      const webhookBody = JSON.stringify({
        object: "page",
        entry: [
          {
            id: testPageId,
            changes: [
              {
                field: "leadgen",
                value: {
                  leadgen_id: leadId,
                  form_id: testFormId,
                  page_id: testPageId,
                },
              },
            ],
          },
        ],
      });

      const sig = generateHmacSignature(webhookBody, testAppSecret);
      const makeReq = () =>
        new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-hub-signature-256": `sha256=${sig}`,
          },
          body: webhookBody,
        });

      // 1st delivery
      const res1 = await handleMetaWebhookPost(makeReq());
      const json1 = await res1.json();
      expect(json1.results[0].status).toBe("SUCCESS");
      createdLeadIds.push(json1.results[0].leadId);
      createdContactIds.push(json1.results[0].contactId);
      createdEventIds.push(json1.results[0].eventId);

      // 2nd delivery (Meta retry)
      const res2 = await handleMetaWebhookPost(makeReq());
      const json2 = await res2.json();
      expect(json2.results[0].status).toBe("ALREADY_PROCESSED");

      // Verify database count for this phone is strictly 1
      const count = await prisma.lead.count({
        where: { contact: { phone: "9876599002" } },
      });
      expect(count).toBe(1);
    });

    it("should preserve existing lead stage and ownership when contact submits via Meta again", async () => {
      const phone = "9876599003";

      // 1. Create first lead
      const leadId1 = `LEAD_RE_INQ_1_${Date.now()}`;
      mockGraphLeads.set(leadId1, {
        id: leadId1,
        created_time: new Date().toISOString(),
        form_id: testFormId,
        page_id: testPageId,
        field_data: [
          { name: "full_name", values: ["Suresh Raina"] },
          { name: "phone_number", values: [phone] },
        ],
      });

      const body1 = JSON.stringify({
        object: "page",
        entry: [
          {
            id: testPageId,
            changes: [{ field: "leadgen", value: { leadgen_id: leadId1, form_id: testFormId } }],
          },
        ],
      });
      const sig1 = generateHmacSignature(body1, testAppSecret);
      const res1 = await handleMetaWebhookPost(
        new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
          method: "POST",
          headers: { "x-hub-signature-256": `sha256=${sig1}` },
          body: body1,
        })
      );
      const json1 = await res1.json();
      const firstLeadId = json1.results[0].leadId;
      createdLeadIds.push(firstLeadId);
      createdContactIds.push(json1.results[0].contactId);
      createdEventIds.push(json1.results[0].eventId);

      // Advance stage to QUALIFIED_LEAD
      await prisma.lead.update({
        where: { id: firstLeadId },
        data: { stage: "QUALIFIED_LEAD" },
      });

      // 2. Submit second lead for same contact with new Meta leadgen_id
      const leadId2 = `LEAD_RE_INQ_2_${Date.now()}`;
      mockGraphLeads.set(leadId2, {
        id: leadId2,
        created_time: new Date().toISOString(),
        form_id: testFormId,
        page_id: testPageId,
        field_data: [
          { name: "full_name", values: ["Suresh Raina"] },
          { name: "phone_number", values: [phone] },
          { name: "configuration", values: ["Penthouse"] },
        ],
      });

      const body2 = JSON.stringify({
        object: "page",
        entry: [
          {
            id: testPageId,
            changes: [{ field: "leadgen", value: { leadgen_id: leadId2, form_id: testFormId } }],
          },
        ],
      });
      const sig2 = generateHmacSignature(body2, testAppSecret);
      const res2 = await handleMetaWebhookPost(
        new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
          method: "POST",
          headers: { "x-hub-signature-256": `sha256=${sig2}` },
          body: body2,
        })
      );
      const json2 = await res2.json();
      expect(json2.results[0].outcome).toBe("LINKED_EXISTING");
      expect(json2.results[0].leadId).toBe(firstLeadId);
      createdEventIds.push(json2.results[0].eventId);

      // Verify stage remained QUALIFIED_LEAD and was not overwritten
      const leadAfter = await prisma.lead.findUnique({
        where: { id: firstLeadId },
      });
      expect(leadAfter?.stage).toBe("QUALIFIED_LEAD");
    });
  });

  describe("5. Error Handling, Rate Limits & Retry Classification", () => {
    it("should classify rate limits and timeouts as retryable", async () => {
      // 1. Timeout error
      const timeoutBody = JSON.stringify({
        object: "page",
        entry: [
          {
            id: testPageId,
            changes: [{ field: "leadgen", value: { leadgen_id: "LEAD_TIMEOUT", form_id: testFormId } }],
          },
        ],
      });
      const sig1 = generateHmacSignature(timeoutBody, testAppSecret);
      const res1 = await handleMetaWebhookPost(
        new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
          method: "POST",
          headers: { "x-hub-signature-256": `sha256=${sig1}` },
          body: timeoutBody,
        })
      );
      const json1 = await res1.json();
      expect(json1.results[0].status).toBe("FAILED");
      expect(json1.results[0].retryable).toBe(true);

      // 2. Rate limit error
      const rateLimitBody = JSON.stringify({
        object: "page",
        entry: [
          {
            id: testPageId,
            changes: [{ field: "leadgen", value: { leadgen_id: "LEAD_RATE_LIMIT", form_id: testFormId } }],
          },
        ],
      });
      const sig2 = generateHmacSignature(rateLimitBody, testAppSecret);
      const res2 = await handleMetaWebhookPost(
        new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
          method: "POST",
          headers: { "x-hub-signature-256": `sha256=${sig2}` },
          body: rateLimitBody,
        })
      );
      const json2 = await res2.json();
      expect(json2.results[0].status).toBe("FAILED");
      expect(json2.results[0].retryable).toBe(true);
    });

    it("should classify expired token as non-retryable permanent error", async () => {
      const expiredBody = JSON.stringify({
        object: "page",
        entry: [
          {
            id: testPageId,
            changes: [{ field: "leadgen", value: { leadgen_id: "LEAD_EXPIRED_TOKEN", form_id: testFormId } }],
          },
        ],
      });
      const sig = generateHmacSignature(expiredBody, testAppSecret);
      const res = await handleMetaWebhookPost(
        new NextRequest("http://localhost:3000/api/integrations/meta/webhook", {
          method: "POST",
          headers: { "x-hub-signature-256": `sha256=${sig}` },
          body: expiredBody,
        })
      );
      const json = await res.json();
      expect(json.results[0].status).toBe("FAILED");
      expect(json.results[0].retryable).toBe(false);
    });
  });
});
