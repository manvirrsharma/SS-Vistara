import { prisma } from "../src/lib/prisma";
import { IntegrationProvider, IntegrationEventStatus, Role } from "@prisma/client";
import {
  createIntegrationAccountSafe,
  updateIntegrationAccountSafe,
  getAccountDecryptedSecret,
  registerIntegrationEventSafe,
} from "../src/lib/integrations/lifecycle";
import {
  generateHmacSignature,
  verifyHmacSignature,
  redactSensitiveData,
} from "../src/lib/integrations/crypto";
import { processWebsiteLeadIngestion } from "../src/lib/integrations/websiteIngestion";
import { POST as handleWebsiteLeadPost } from "../src/app/api/integrations/website/leads/route";
import { NextRequest } from "next/server";

const TEST_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("Phase 7B.2: Website Lead-Form Integration Pipeline", () => {
  let adminUser: any;
  let callerUser: any;
  let testProject: any;
  let testAccount: any;
  let testSecret = "secret-website-form-token-12345";

  let createdAccountIds: string[] = [];
  let createdEventIds: string[] = [];
  let createdLeadIds: string[] = [];
  let createdContactIds: string[] = [];

  beforeAll(async () => {
    process.env.INTEGRATION_ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;

    // 1. Create or fetch Admin user
    adminUser = await prisma.user.findFirst({
      where: { email: "admin_p7b2@agency.com" },
    });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: "admin_p7b2@agency.com",
          name: "Admin Phase 7B.2",
          passwordHash: "hash",
          role: "ADMIN",
          status: "ACTIVE",
        },
      });
    }

    // 2. Calling executive user (eligible for lead assignment)
    callerUser = await prisma.user.findFirst({
      where: { email: "caller_p7b2@agency.com" },
    });
    if (!callerUser) {
      callerUser = await prisma.user.create({
        data: {
          email: "caller_p7b2@agency.com",
          name: "Caller Phase 7B.2",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "ACTIVE",
        },
      });
    }

    // 3. Active Project for testing project attribution
    testProject = await prisma.project.findFirst({
      where: { code: "PRJ-P7B2" },
    });
    if (!testProject) {
      testProject = await prisma.project.create({
        data: {
          name: "Green Valley Heights",
          code: "PRJ-P7B2",
          status: "ACTIVE",
          address: "123 ITPL Main Road",
          locality: "Whitefield",
          city: "Bengaluru",
          state: "Karnataka",
        },
      });
    }


    // 4. Create Integration Account
    testAccount = await createIntegrationAccountSafe(adminUser, {
      provider: IntegrationProvider.WEBSITE_FORM,
      name: `Main Website Lead Form ${Date.now()}`,
      isEnabled: true,
      nonSensitiveConfig: {
        formSlug: "contact-form",
        defaultProjectId: testProject.id,
        allowedOrigins: ["https://example-realty.com"],
      },
      secretValue: testSecret,
    });
    createdAccountIds.push(testAccount.id);
  });

  afterAll(async () => {
    // Cleanup leads & contacts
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

    // Cleanup events & accounts
    if (createdEventIds.length > 0) {
      await prisma.integrationEvent.deleteMany({ where: { id: { in: createdEventIds } } });
    }

    if (createdAccountIds.length > 0) {
      await prisma.integrationAccount.deleteMany({ where: { id: { in: createdAccountIds } } });
    }

    // Cleanup test project
    if (testProject) {
      await prisma.project.deleteMany({ where: { id: testProject.id } });
    }

    // Cleanup users
    await prisma.user.deleteMany({
      where: { email: { in: ["admin_p7b2@agency.com", "caller_p7b2@agency.com"] } },
    });
  });

  describe("1. HMAC Signature & Cryptographic Verification", () => {
    it("should compute and verify valid HMAC signatures in constant time", () => {
      const payloadStr = JSON.stringify({ name: "Aarav Gupta", phone: "9876543210" });
      const sig = generateHmacSignature(payloadStr, testSecret);

      expect(verifyHmacSignature(payloadStr, testSecret, sig)).toBe(true);
      expect(verifyHmacSignature(payloadStr, "wrong-secret", sig)).toBe(false);
      expect(verifyHmacSignature(payloadStr, testSecret, "bad-signature")).toBe(false);
      expect(verifyHmacSignature(payloadStr + "tampered", testSecret, sig)).toBe(false);
    });

    it("should decrypt account secret cleanly server-side without exposing in account output", async () => {
      // Fetch raw database record (where nonSensitiveConfig has __encryptedSecret)
      const rawDbAccount = await prisma.integrationAccount.findUnique({
        where: { id: testAccount.id },
      });
      const decrypted = getAccountDecryptedSecret(rawDbAccount);
      expect(decrypted).toBe(testSecret);

      // Verify sanitized output returned to API consumers has no plain secret or ciphertext
      expect((testAccount.nonSensitiveConfig as any).__encryptedSecret).toBeUndefined();
    });
  });


  describe("2. Public Website Ingestion Endpoint Authentication & Authorization", () => {
    it("should reject requests when integration account is disabled", async () => {
      const disabledAcc = await createIntegrationAccountSafe(adminUser, {
        provider: IntegrationProvider.WEBSITE_FORM,
        name: `Disabled Form ${Date.now()}`,
        isEnabled: false,
        secretValue: "some-secret",
      });
      createdAccountIds.push(disabledAcc.id);

      const body = JSON.stringify({ name: "Test Lead", phone: "9876500001" });
      const sig = generateHmacSignature(body, "some-secret");

      const req = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": disabledAcc.id,
          "x-estatecore-signature": sig,
        },
        body,
      });

      const res = await handleWebsiteLeadPost(req);
      const json = await res.json();

      expect(res.status).toBe(403);
      expect(json.error).toMatch(/disabled/i);
    });

    it("should reject unauthorized requests with missing or invalid credentials", async () => {
      const body = JSON.stringify({ name: "Tampered Lead", phone: "9876500002" });

      const req = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": "bad-signature-hex-1234",
        },
        body,
      });

      const res = await handleWebsiteLeadPost(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toMatch(/Unauthorized/i);
    });

    it("should reject payload exceeding 128KB limit", async () => {
      const hugeData = "A".repeat(130 * 1024);
      const body = JSON.stringify({ name: "Big Data", phone: "9876500003", hugeData });

      const req = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-api-key": testSecret,
        },
        body,
      });

      const res = await handleWebsiteLeadPost(req);
      const json = await res.json();

      expect(res.status).toBe(413);
      expect(json.error).toMatch(/exceeds maximum allowed size/i);
    });

    it("should reject forbidden origin when allowedOrigins is configured", async () => {
      const body = JSON.stringify({ name: "Hacker Origin", phone: "9876500004" });
      const sig = generateHmacSignature(body, testSecret);

      const req = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": sig,
          origin: "https://malicious-site.com",
        },
        body,
      });

      const res = await handleWebsiteLeadPost(req);
      const json = await res.json();

      expect(res.status).toBe(403);
      expect(json.error).toMatch(/Origin is not permitted/i);
    });
  });

  describe("3. Lead Validation & Field Scrubbing", () => {
    it("should reject missing buyer name or missing/invalid phone number", async () => {
      // 1. Missing name
      const body1 = JSON.stringify({ phone: "9876500010" });
      const sig1 = generateHmacSignature(body1, testSecret);
      const req1 = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": sig1,
        },
        body: body1,
      });
      const res1 = await handleWebsiteLeadPost(req1);
      const json1 = await res1.json();
      expect(res1.status).toBe(400);
      expect(json1.error).toMatch(/'name' is required/i);

      // 2. Invalid phone
      const body2 = JSON.stringify({ name: "Valid Name", phone: "123" });
      const sig2 = generateHmacSignature(body2, testSecret);
      const req2 = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": sig2,
        },
        body: body2,
      });
      const res2 = await handleWebsiteLeadPost(req2);
      const json2 = await res2.json();
      expect(res2.status).toBe(400);
      expect(json2.error).toMatch(/Invalid or missing phone/i);
    });

    it("should reject inactive or non-existent project attribution", async () => {
      const body = JSON.stringify({
        name: "Vijay Kumar",
        phone: "9876500011",
        projectId: "non-existent-project-uuid",
      });
      const sig = generateHmacSignature(body, testSecret);

      const req = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": sig,
        },
        body,
      });

      const res = await handleWebsiteLeadPost(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.error).toMatch(/Specified project .* does not exist or is not active/i);
    });

    it("should safely ignore client-supplied internal fields (roles, stage, ownerId)", async () => {
      const phone = "9876500012";
      const body = JSON.stringify({
        name: "Field Injection Test",
        phone,
        // Attempted internal field injection:
        stage: "BOOKING_WON",
        ownerId: "hacked-user-id",
        role: "SUPER_ADMIN",
        doNotCall: true,
        notes: "Real user notes",
      });
      const sig = generateHmacSignature(body, testSecret);

      const req = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": sig,
        },
        body,
      });

      const res = await handleWebsiteLeadPost(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.outcome).toBe("CREATED");
      createdLeadIds.push(json.leadId);
      createdContactIds.push(json.contactId);

      // Verify lead in DB was created with stage NEW_LEAD and NOT BOOKING_WON
      const leadInDb = await prisma.lead.findUnique({
        where: { id: json.leadId },
      });
      expect(leadInDb?.stage).toBe("NEW_LEAD");
      expect(leadInDb?.qualificationStatus).toBe("UNQUALIFIED");
    });
  });

  describe("4. Duplicate Matching, Non-Destructive Update & DNC Protection", () => {
    it("should link repeated inquiry for existing contact without overwriting ownership or stage", async () => {
      const phone = "9876500020";

      // 1. First submission: creates contact & lead
      const body1 = JSON.stringify({
        name: "Pooja Hegde",
        phone,
        notes: "Interested in 3BHK",
        budgetMin: "75L",
        budgetMax: "1.2Cr",
      });
      const sig1 = generateHmacSignature(body1, testSecret);

      const req1 = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": sig1,
        },
        body: body1,
      });

      const res1 = await handleWebsiteLeadPost(req1);
      const json1 = await res1.json();
      expect(res1.status).toBe(200);
      expect(json1.outcome).toBe("CREATED");
      createdLeadIds.push(json1.leadId);
      createdContactIds.push(json1.contactId);

      // Advance lead to QUALIFIED_LEAD manually to test stage preservation
      await prisma.lead.update({
        where: { id: json1.leadId },
        data: { stage: "QUALIFIED_LEAD" },
      });

      // 2. Second submission with same phone number
      const body2 = JSON.stringify({
        name: "Pooja Hegde",
        phone,
        notes: "Follow up: Wants penthouse price list",
        budgetMin: "1Cr",
        budgetMax: "2Cr",
      });
      const sig2 = generateHmacSignature(body2, testSecret);

      const req2 = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": sig2,
        },
        body: body2,
      });

      const res2 = await handleWebsiteLeadPost(req2);
      const json2 = await res2.json();

      expect(res2.status).toBe(200);
      expect(json2.outcome).toBe("LINKED_EXISTING");
      expect(json2.leadId).toBe(json1.leadId);
      expect(json2.contactId).toBe(json1.contactId);

      // Verify stage remained QUALIFIED_LEAD and was NOT reset to NEW_LEAD
      const leadAfter = await prisma.lead.findUnique({
        where: { id: json1.leadId },
      });
      expect(leadAfter?.stage).toBe("QUALIFIED_LEAD");
      expect(leadAfter?.notes).toContain("penthouse price list");
    });

    it("should strictly respect Do Not Call (DNC) list and reject outreach", async () => {
      const dncPhone = "9876500030";

      // Seed contact marked as doNotCall = true
      const dncContact = await prisma.contact.create({
        data: {
          name: "DNC Registered User",
          phone: dncPhone,
          doNotCall: true,
          type: "BUYER",
        },
      });
      createdContactIds.push(dncContact.id);

      const body = JSON.stringify({
        name: "DNC Registered User",
        phone: dncPhone,
        notes: "Please call me ASAP",
      });
      const sig = generateHmacSignature(body, testSecret);

      const req = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-estatecore-account-id": testAccount.id,
          "x-estatecore-signature": sig,
        },
        body,
      });

      const res = await handleWebsiteLeadPost(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.outcome).toBe("DNC_REJECTED");
      expect(json.leadId).toBeNull();
      expect(json.contactId).toBe(dncContact.id);

      // Verify no lead was created
      const count = await prisma.lead.count({ where: { contactId: dncContact.id } });
      expect(count).toBe(0);
    });
  });

  describe("5. Idempotency & Concurrent Submissions", () => {
    it("should handle repeated idempotency key gracefully without duplicate lead or activity", async () => {
      const idempotencyKey = `form_sub_${Date.now()}_abc`;
      const body = JSON.stringify({
        submissionId: idempotencyKey,
        name: "Idempotent User",
        phone: "9876500040",
      });
      const sig = generateHmacSignature(body, testSecret);

      const makeRequest = () =>
        new NextRequest("http://localhost:3000/api/integrations/website/leads", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-estatecore-account-id": testAccount.id,
            "x-estatecore-signature": sig,
          },
          body,
        });

      // First call
      const res1 = await handleWebsiteLeadPost(makeRequest());
      const json1 = await res1.json();
      expect(res1.status).toBe(200);
      expect(json1.success).toBe(true);
      expect(json1.outcome).toBe("CREATED");
      createdLeadIds.push(json1.leadId);
      createdContactIds.push(json1.contactId);
      createdEventIds.push(json1.eventId);

      // Second call with same idempotency key (network retry)
      const res2 = await handleWebsiteLeadPost(makeRequest());
      const json2 = await res2.json();
      expect(res2.status).toBe(200);
      expect(json2.idempotent).toBe(true);
      expect(json2.eventId).toBe(json1.eventId);

      // Verify only 1 contact and 1 lead exists for this phone
      const leadCount = await prisma.lead.count({
        where: { contact: { phone: "9876500040" } },
      });
      expect(leadCount).toBe(1);
    });

    it("should safely handle concurrent requests for identical phone via PostgreSQL advisory lock", async () => {
      const concurrentPhone = "9876500050";

      const makeBody = (idx: number) =>
        JSON.stringify({
          submissionId: `conc_${Date.now()}_${idx}`,
          name: `Concurrent User ${idx}`,
          phone: concurrentPhone,
        });

      const promises = [0, 1, 2].map((idx) => {
        const body = makeBody(idx);
        const sig = generateHmacSignature(body, testSecret);
        const req = new NextRequest("http://localhost:3000/api/integrations/website/leads", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-estatecore-account-id": testAccount.id,
            "x-estatecore-signature": sig,
          },
          body,
        });
        return handleWebsiteLeadPost(req);
      });

      const results = await Promise.all(promises);
      const jsonResults = await Promise.all(results.map((r) => r.json()));

      jsonResults.forEach((json) => {
        expect(json.success).toBe(true);
        if (json.leadId) createdLeadIds.push(json.leadId);
        if (json.contactId) createdContactIds.push(json.contactId);
        if (json.eventId) createdEventIds.push(json.eventId);
      });

      // Verify exactly ONE contact was created
      const contactCount = await prisma.contact.count({
        where: { phone: concurrentPhone },
      });
      expect(contactCount).toBe(1);

      // Outcomes should be 1 CREATED and 2 LINKED_EXISTING
      const outcomes = jsonResults.map((j) => j.outcome);
      expect(outcomes.filter((o) => o === "CREATED").length).toBe(1);
      expect(outcomes.filter((o) => o === "LINKED_EXISTING").length).toBe(2);
    });
  });
});
