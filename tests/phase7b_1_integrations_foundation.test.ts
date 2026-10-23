import {
  encryptSecret,
  decryptSecret,
  maskSecret,
  redactSensitiveData,
} from "../src/lib/integrations/crypto";
import {
  createIntegrationAccountSafe,
  updateIntegrationAccountSafe,
  registerIntegrationEventSafe,
  transitionEventStateSafe,
  calculateBackoffMs,
  classifyError,
} from "../src/lib/integrations/lifecycle";
import { hasPermission } from "../src/lib/permissions";
import { prisma } from "../src/lib/prisma";
import { IntegrationProvider, IntegrationEventStatus } from "@prisma/client";

// Set a dedicated 32-byte (64 hex character) test key for AES-256-GCM
const TEST_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("Phase 7B.1: Integration Foundation, Security & Lifecycle", () => {
  let adminUser: any;
  let callingExecutiveUser: any;
  let createdAccountIds: string[] = [];
  let createdEventIds: string[] = [];

  beforeAll(async () => {
    process.env.INTEGRATION_ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;

    // 1. Admin user with integrations: { view, edit }
    adminUser = await prisma.user.findFirst({
      where: { email: "admin_p7b1@agency.com" },
    });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: "admin_p7b1@agency.com",
          name: "Admin Phase 7B.1",
          passwordHash: "hash",
          role: "ADMIN",
          status: "ACTIVE",
        },
      });
    }

    // 2. Calling Executive without integrations access
    callingExecutiveUser = await prisma.user.findFirst({
      where: { email: "caller_p7b1@agency.com" },
    });
    if (!callingExecutiveUser) {
      callingExecutiveUser = await prisma.user.create({
        data: {
          email: "caller_p7b1@agency.com",
          name: "Caller Phase 7B.1",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "ACTIVE",
        },
      });
    }
  });

  afterAll(async () => {
    // Cleanup events
    if (createdEventIds.length > 0) {
      await prisma.integrationEvent.deleteMany({
        where: { id: { in: createdEventIds } },
      });
    }

    // Cleanup accounts
    if (createdAccountIds.length > 0) {
      await prisma.integrationAccount.deleteMany({
        where: { id: { in: createdAccountIds } },
      });
    }

    // Cleanup users
    await prisma.user.deleteMany({
      where: {
        email: { in: ["admin_p7b1@agency.com", "caller_p7b1@agency.com"] },
      },
    });
  });

  describe("1. Credential Security & AES-256-GCM Authenticated Encryption", () => {
    it("should encrypt and decrypt secrets cleanly with authenticating tag", () => {
      const secret = "whsec_meta_test_secret_key_999";
      const cipher = encryptSecret(secret);

      expect(cipher.startsWith("v1:")).toBe(true);
      const parts = cipher.split(":");
      expect(parts.length).toBe(4);

      const decrypted = decryptSecret(cipher);
      expect(decrypted).toBe(secret);
    });

    it("should fail closed when encryption key is absent or invalid length", () => {
      const originalKey = process.env.INTEGRATION_ENCRYPTION_KEY;

      // Absent key
      delete process.env.INTEGRATION_ENCRYPTION_KEY;
      expect(() => encryptSecret("test")).toThrow("INTEGRATION_ENCRYPTION_KEY is not configured");

      // Too short key
      process.env.INTEGRATION_ENCRYPTION_KEY = "short-key";
      expect(() => encryptSecret("test")).toThrow("must be a 64-character hexadecimal string");

      // Non-hex characters
      process.env.INTEGRATION_ENCRYPTION_KEY = "g".repeat(64);
      expect(() => encryptSecret("test")).toThrow("must be a 64-character hexadecimal string");

      // Restore key
      process.env.INTEGRATION_ENCRYPTION_KEY = originalKey;
    });

    it("should mask secrets safely for UI display without exposing full secret", () => {
      expect(maskSecret("EAABwz...xyz12345")).toBe("EAAB••••••••2345");
      expect(maskSecret("short")).toBe("••••••••");
      expect(maskSecret(null)).toBe("••••••••");
    });

    it("should redact sensitive fields from nested objects and arrays", () => {
      const rawPayload = {
        formId: "FORM-123",
        user_name: "Rahul Sharma",
        accessToken: "EAABxyzSECRET",
        client_secret: "supersecret",
        nested: {
          app_secret: "nested_secret",
          public_info: "ok",
        },
      };

      const redacted = redactSensitiveData(rawPayload);
      expect(redacted.formId).toBe("FORM-123");
      expect(redacted.user_name).toBe("Rahul Sharma");
      expect(redacted.accessToken).toBe("[REDACTED]");
      expect(redacted.client_secret).toBe("[REDACTED]");
      expect(redacted.nested.app_secret).toBe("[REDACTED]");
      expect(redacted.nested.public_info).toBe("ok");
    });
  });

  describe("2. Integration Account Lifecycle & Safe Output", () => {
    it("should create an integration account with encrypted secret and redacted output", async () => {
      const account = await createIntegrationAccountSafe(adminUser, {
        provider: IntegrationProvider.WEBSITE_FORM,
        name: `Website Contact Form ${Date.now()}`,
        isEnabled: true,
        nonSensitiveConfig: { formSlug: "contact-us", endpointUrl: "/api/leads" },
        secretValue: "webhook-signing-token-abc123",
      });

      expect(account.id).toBeDefined();
      createdAccountIds.push(account.id);

      // Verify that output does NOT contain the encrypted ciphertext
      expect(account.nonSensitiveConfig.__encryptedSecret).toBeUndefined();
      expect(account.nonSensitiveConfig.__secretMasked).toBe("webh••••••••c123");

      // Verify in DB that it is stored encrypted
      const dbAccount = await prisma.integrationAccount.findUnique({
        where: { id: account.id },
      });
      const storedConfig = dbAccount?.nonSensitiveConfig as any;
      expect(storedConfig.__encryptedSecret).toBeDefined();
      expect(storedConfig.__encryptedSecret.startsWith("v1:")).toBe(true);

      // Verify ciphertext can be decrypted back to original
      const decrypted = decryptSecret(storedConfig.__encryptedSecret);
      expect(decrypted).toBe("webhook-signing-token-abc123");
    });

    it("should prevent duplicate account creation for the same provider and name", async () => {
      const name = `Duplicate Check ${Date.now()}`;
      const acc = await createIntegrationAccountSafe(adminUser, {
        provider: IntegrationProvider.META_LEAD_ADS,
        name,
      });
      createdAccountIds.push(acc.id);

      await expect(
        createIntegrationAccountSafe(adminUser, {
          provider: IntegrationProvider.META_LEAD_ADS,
          name,
        })
      ).rejects.toThrow("already exists");
    });
  });

  describe("3. Idempotent Event Registration & Concurrency Protection", () => {
    it("should register an integration event and detect duplicate event deliveries idempotently", async () => {
      const externalEventId = `meta-lead-evt-${Date.now()}`;

      const res1 = await registerIntegrationEventSafe({
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "leadgen_lead",
        externalEventId,
        payload: { leadgen_id: "12345", ad_id: "67890", name: "Amit Kumar" },
      });

      expect(res1.isDuplicate).toBe(false);
      expect(res1.event.status).toBe(IntegrationEventStatus.PENDING);
      expect(res1.event.attemptCount).toBe(0);
      createdEventIds.push(res1.event.id);

      // Re-registering the same event must return isDuplicate: true without duplicate rows
      const res2 = await registerIntegrationEventSafe({
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "leadgen_lead",
        externalEventId,
        payload: { leadgen_id: "12345", ad_id: "67890", name: "Amit Kumar" },
      });

      expect(res2.isDuplicate).toBe(true);
      expect(res2.event.id).toBe(res1.event.id);

      const count = await prisma.integrationEvent.count({
        where: { externalEventId },
      });
      expect(count).toBe(1);
    });

    it("should handle simulated concurrent duplicate registration safely with transaction advisory locks", async () => {
      const externalEventId = `concurrent-evt-${Date.now()}`;

      // Run 3 concurrent registration calls for the same event
      const results = await Promise.all([
        registerIntegrationEventSafe({
          provider: IntegrationProvider.WEBSITE_FORM,
          eventType: "form_submission",
          externalEventId,
          payload: { user: "Parallel 1" },
        }),
        registerIntegrationEventSafe({
          provider: IntegrationProvider.WEBSITE_FORM,
          eventType: "form_submission",
          externalEventId,
          payload: { user: "Parallel 2" },
        }),
        registerIntegrationEventSafe({
          provider: IntegrationProvider.WEBSITE_FORM,
          eventType: "form_submission",
          externalEventId,
          payload: { user: "Parallel 3" },
        }),
      ]);

      results.forEach((r) => createdEventIds.push(r.event.id));

      const newRegistrations = results.filter((r) => !r.isDuplicate);
      const duplicates = results.filter((r) => r.isDuplicate);

      expect(newRegistrations.length).toBe(1);
      expect(duplicates.length).toBe(2);
    });
  });

  describe("4. Event Lifecycle Transitions, Bounded Retries & Backoff", () => {
    it("should compute exponential backoff intervals properly", () => {
      expect(calculateBackoffMs(0)).toBe(1000); // 1s
      expect(calculateBackoffMs(1)).toBe(2000); // 2s
      expect(calculateBackoffMs(2)).toBe(4000); // 4s
      expect(calculateBackoffMs(3)).toBe(8000); // 8s
      expect(calculateBackoffMs(4)).toBe(16000); // 16s
    });

    it("should classify errors into retryable vs non-retryable safely", () => {
      const retryable = classifyError(new Error("ETIMEDOUT: Connection dropped upstream"));
      expect(retryable.isRetryable).toBe(true);
      expect(retryable.safeMessage).toContain("Temporary upstream network");

      const permanent = classifyError(new Error("ValidationError: Phone number is malformed"));
      expect(permanent.isRetryable).toBe(false);
      expect(permanent.safeMessage).toContain("Non-retryable");
    });

    it("should keep status PENDING with retry notice if error is retryable and attemptCount < MAX", async () => {
      const externalEventId = `retry-evt-${Date.now()}`;
      const reg = await registerIntegrationEventSafe({
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "leadgen_lead",
        externalEventId,
        payload: { attempt: 1 },
      });
      createdEventIds.push(reg.event.id);

      const failedAttempt1 = await transitionEventStateSafe(reg.event.id, IntegrationEventStatus.FAILED, {
        errorMessage: "Network timeout",
        isRetryable: true,
      });

      expect(failedAttempt1.status).toBe(IntegrationEventStatus.PENDING);
      expect(failedAttempt1.attemptCount).toBe(1);
      expect(failedAttempt1.errorMessage).toContain("[Attempt 1/5]");
      expect(failedAttempt1.errorMessage).toContain("Next retry in 2s");
    });

    it("should transition to terminal FAILED once attempt count is exhausted", async () => {
      const externalEventId = `exhaust-evt-${Date.now()}`;
      const reg = await registerIntegrationEventSafe({
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "leadgen_lead",
        externalEventId,
        payload: { attempt: 1 },
      });
      createdEventIds.push(reg.event.id);

      // Fast forward to 4 attempts
      await prisma.integrationEvent.update({
        where: { id: reg.event.id },
        data: { attemptCount: 4 },
      });

      // 5th attempt failure
      const finalAttempt = await transitionEventStateSafe(reg.event.id, IntegrationEventStatus.FAILED, {
        errorMessage: "Downstream endpoint unavailable",
        isRetryable: true,
      });

      expect(finalAttempt.status).toBe(IntegrationEventStatus.FAILED);
      expect(finalAttempt.attemptCount).toBe(5);
      expect(finalAttempt.errorMessage).toContain("[Exhausted 5/5]");
    });

    it("should disallow invalid transitions out of terminal PROCESSED state", async () => {
      const externalEventId = `processed-evt-${Date.now()}`;
      const reg = await registerIntegrationEventSafe({
        provider: IntegrationProvider.META_LEAD_ADS,
        eventType: "leadgen_lead",
        externalEventId,
        payload: { test: true },
      });
      createdEventIds.push(reg.event.id);

      const processed = await transitionEventStateSafe(reg.event.id, IntegrationEventStatus.PROCESSED);
      expect(processed.status).toBe(IntegrationEventStatus.PROCESSED);

      // Transitioning again should throw
      await expect(
        transitionEventStateSafe(reg.event.id, IntegrationEventStatus.FAILED, {
          errorMessage: "Should not allow transition after success",
        })
      ).rejects.toThrow("cannot transition");
    });
  });

  describe("5. Role-Based Access Control on Integrations", () => {
    it("should grant integrations view and edit permission to ADMIN", () => {
      expect(hasPermission(adminUser.role, "integrations", "view")).toBe(true);
      expect(hasPermission(adminUser.role, "integrations", "edit")).toBe(true);
    });

    it("should disallow integrations access to CALLING_EXECUTIVE and SALES_PERSON", () => {
      expect(hasPermission("CALLING_EXECUTIVE", "integrations", "view")).toBe(false);
      expect(hasPermission("CALLING_EXECUTIVE", "integrations", "edit")).toBe(false);
      expect(hasPermission("SALES_PERSON", "integrations", "view")).toBe(false);
      expect(hasPermission("SALES_PERSON", "integrations", "edit")).toBe(false);
    });
  });
});
