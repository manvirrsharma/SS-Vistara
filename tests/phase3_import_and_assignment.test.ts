import { prisma } from "../src/lib/prisma";
import {
  normalizePhone,
  normalizeEmail,
  isValidPhone,
  isValidEmail,
  parseBudgetValue,
  sanitizeForCsv,
} from "../src/lib/leadImport/normalize";
import {
  parseSpreadsheet,
  suggestColumnMappings,
  validateMappedRows,
} from "../src/lib/leadImport/parser";
import { analyzeDuplicates } from "../src/lib/leadImport/duplicateDetection";
import {
  getEligibleStaff,
  calculateEvenDistribution,
} from "../src/lib/leadImport/assignment";
import { commitLeadImport } from "../src/lib/leadImport/commitImport";
import * as XLSX from "xlsx";

describe("Phase 3: Lead Import, Duplicate Detection & Deterministic Assignment", () => {
  let testUserOwner: any;
  let testStaff1: any;
  let testStaff2: any;
  let createdBatchIds: string[] = [];
  let createdContactIds: string[] = [];
  let createdLeadIds: string[] = [];

  beforeAll(async () => {
    // Ensure test users exist in PostgreSQL
    testUserOwner = await prisma.user.findFirst({
      where: { email: "owner@agency.com" },
    });
    if (!testUserOwner) {
      testUserOwner = await prisma.user.create({
        data: {
          email: "owner@agency.com",
          name: "Agency Owner",
          passwordHash: "hash",
          role: "OWNER",
          status: "ACTIVE",
        },
      });
    }

    testStaff1 = await prisma.user.findFirst({
      where: { email: "staff1_p3@agency.com" },
    });
    if (!testStaff1) {
      testStaff1 = await prisma.user.create({
        data: {
          email: "staff1_p3@agency.com",
          name: "Test Staff Alpha",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "ACTIVE",
        },
      });
    }

    testStaff2 = await prisma.user.findFirst({
      where: { email: "staff2_p3@agency.com" },
    });
    if (!testStaff2) {
      testStaff2 = await prisma.user.create({
        data: {
          email: "staff2_p3@agency.com",
          name: "Test Staff Beta",
          passwordHash: "hash",
          role: "SALES_PERSON",
          status: "ACTIVE",
        },
      });
    }
  });

  afterAll(async () => {
    // Cleanup created test records
    if (createdLeadIds.length > 0) {
      await prisma.lead.deleteMany({
        where: { id: { in: createdLeadIds } },
      });
    }
    if (createdContactIds.length > 0) {
      await prisma.contact.deleteMany({
        where: { id: { in: createdContactIds } },
      });
    }
    if (createdBatchIds.length > 0) {
      await prisma.importBatch.deleteMany({
        where: { id: { in: createdBatchIds } },
      });
    }
    await prisma.$disconnect();
  });

  describe("1. Normalization, Validation & Formula Injection Defense", () => {
    test("normalizes phone numbers to standard format", () => {
      expect(normalizePhone("+91 98765-43210")).toBe("9876543210");
      expect(normalizePhone("09876543210")).toBe("9876543210");
      expect(normalizePhone("919876543210")).toBe("9876543210");
      expect(normalizePhone("9876543210")).toBe("9876543210");
      expect(normalizePhone(null)).toBe("");
    });

    test("validates valid vs invalid phone formats", () => {
      expect(isValidPhone("9876543210")).toBe(true);
      expect(isValidPhone("+91-9876543210")).toBe(true);
      expect(isValidPhone("12345")).toBe(false);
      expect(isValidPhone("abcdefghij")).toBe(false);
    });

    test("normalizes and validates email formats", () => {
      expect(normalizeEmail(" Buyer@Domain.COM ")).toBe("buyer@domain.com");
      expect(isValidEmail("valid.buyer@example.com")).toBe(true);
      expect(isValidEmail("invalid-email-address")).toBe(false);
      expect(isValidEmail("")).toBe(true); // Optional
    });

    test("parses textual budget values correctly", () => {
      expect(parseBudgetValue("45L")).toBe(4500000);
      expect(parseBudgetValue("1.5 Cr")).toBe(15000000);
      expect(parseBudgetValue("₹ 75,00,000")).toBe(7500000);
      expect(parseBudgetValue("5000000")).toBe(5000000);
      expect(parseBudgetValue(null)).toBeNull();
    });

    test("defends against CSV/Excel formula injection", () => {
      expect(sanitizeForCsv("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
      expect(sanitizeForCsv("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
      expect(sanitizeForCsv("-123")).toBe("'-123");
      expect(sanitizeForCsv("@leak_data")).toBe("'@leak_data");
      expect(sanitizeForCsv("Standard Text")).toBe("Standard Text");
    });
  });

  describe("2. Spreadsheet Parsing & Mapping", () => {
    test("parses CSV buffer and guesses column mapping", () => {
      const csvData = "Client Name,Contact No,Email Address,Budget,Area\nRajesh Kumar,9876511111,rajesh@test.com,60L,Whitefield\nAnita Sharma,9876522222,,1.2 Cr,Indiranagar";
      const buffer = Buffer.from(csvData, "utf-8");

      const parsed = parseSpreadsheet(buffer, "leads_test.csv");
      expect(parsed.totalRows).toBe(2);
      expect(parsed.headers).toContain("Client Name");
      expect(parsed.headers).toContain("Contact No");

      const mapping = suggestColumnMappings(parsed.headers);
      expect(mapping.name).toBe("Client Name");
      expect(mapping.phone).toBe("Contact No");
      expect(mapping.email).toBe("Email Address");
      expect(mapping.budgetMax).toBe("Budget");
    });

    test("parses Excel buffer and validates mapped rows", () => {
      const ws = XLSX.utils.aoa_to_sheet([
        ["Buyer Name", "Phone Number", "Email", "Notes"],
        ["Vikram Malhotra", "9876533333", "vikram@test.com", "Interested in 3BHK"],
        ["", "9876544444", "invalid@test.com", "Missing name row"],
        ["Kavita Patel", "invalid-phone", "kavita@test.com", "Invalid phone row"],
      ]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Leads");
      const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

      const parsed = parseSpreadsheet(buffer, "leads.xlsx");
      const { validRows, invalidRows } = validateMappedRows(parsed.allRows, {
        name: "Buyer Name",
        phone: "Phone Number",
        email: "Email",
        notes: "Notes",
      });

      expect(validRows.length).toBe(1);
      expect(validRows[0].name).toBe("Vikram Malhotra");
      expect(validRows[0].normalizedPhone).toBe("9876533333");

      expect(invalidRows.length).toBe(2);
      expect(invalidRows.some((e) => e.field === "name")).toBe(true);
      expect(invalidRows.some((e) => e.field === "phone")).toBe(true);
    });
  });

  describe("3. Duplicate Detection & DNC Compliance", () => {
    test("detects intra-file duplicates and cross-database contacts", async () => {
      // Create existing contact in real PostgreSQL
      const existingContact = await prisma.contact.create({
        data: {
          name: "Existing Contact Client",
          phone: "9876599999",
          type: "BUYER",
          doNotCall: true, // Flagged DNC
        },
      });
      createdContactIds.push(existingContact.id);

      const rowsToAnalyze: any[] = [
        {
          rowNumber: 2,
          name: "Fresh Client",
          phone: "9876500001",
          normalizedPhone: "9876500001",
          raw: {},
        },
        {
          rowNumber: 3,
          name: "DNC Existing Client",
          phone: "9876599999",
          normalizedPhone: "9876599999",
          raw: {},
        },
        {
          rowNumber: 4,
          name: "Intra-File Duplicate",
          phone: "9876500001", // Duplicate of row 2
          normalizedPhone: "9876500001",
          raw: {},
        },
      ];

      const analysis = await analyzeDuplicates(rowsToAnalyze);

      expect(analysis.cleanRows.length).toBe(1);
      expect(analysis.cleanRows[0].name).toBe("Fresh Client");

      expect(analysis.duplicates.length).toBe(2);
      expect(analysis.dncRows.length).toBe(1);
      expect(analysis.dncRows[0].row.normalizedPhone).toBe("9876599999");
    });
  });

  describe("4. Deterministic Even Distribution (Round-Robin)", () => {
    test("distributes leads evenly across eligible staff", () => {
      const staffPool = [
        { id: "staff-1", name: "Alpha", role: "CALLING_EXECUTIVE" as any, assignedCount: 10 },
        { id: "staff-2", name: "Beta", role: "SALES_PERSON" as any, assignedCount: 5 },
      ];

      // Staff with fewer assigned leads (Beta, count 5) should receive lead 0 first
      const plan = calculateEvenDistribution(5, staffPool);
      expect(plan.length).toBe(5);

      expect(plan[0].assignedStaffId).toBe("staff-2");
      expect(plan[1].assignedStaffId).toBe("staff-1");
      expect(plan[2].assignedStaffId).toBe("staff-2");
      expect(plan[3].assignedStaffId).toBe("staff-1");
      expect(plan[4].assignedStaffId).toBe("staff-2");
    });

    test("handles zero eligible staff by throwing a descriptive error", () => {
      expect(() => calculateEvenDistribution(10, [])).toThrow(
        "No eligible active staff members available for lead distribution."
      );
    });
  });

  describe("5. Transactional Import Commit & History Verification", () => {
    test("commits import batch, creates contacts, leads, and assignment history", async () => {
      const testPhone = "9876588881";
      const validRows: any[] = [
        {
          rowNumber: 2,
          name: "Commit Test Buyer",
          phone: testPhone,
          normalizedPhone: testPhone,
          email: "committest@agency.com",
          source: "WEBSITE",
          budgetMax: 8500000,
          preferredLocation: "Sarjapur Road",
          raw: {},
        },
      ];

      const result = await commitLeadImport({
        batchName: "unit_test_batch.xlsx",
        fileSize: 1024,
        importedById: testUserOwner.id,
        validRows,
        duplicates: [],
        invalidRows: [],
        duplicateStrategy: "SKIP",
        assignmentMode: "SINGLE_USER",
        singleAssigneeId: testStaff1.id,
      });

      createdBatchIds.push(result.batchId);
      createdLeadIds.push(...result.createdLeadIds);

      expect(result.successCount).toBe(1);
      expect(result.createdLeadIds.length).toBe(1);

      // Verify Lead created in PostgreSQL
      const lead = await prisma.lead.findUnique({
        where: { id: result.createdLeadIds[0] },
        include: {
          contact: true,
          assignmentHistory: true,
          stageHistory: true,
        },
      });

      expect(lead).not.toBeNull();
      expect(lead?.contact.phone).toBe(testPhone);
      if (lead?.contact.id) createdContactIds.push(lead.contact.id);
      expect(lead?.assignedToId).toBe(testStaff1.id);

      // Verify LeadAssignmentHistory record created
      expect(lead?.assignmentHistory.length).toBe(1);
      expect(lead?.assignmentHistory[0].assignedToId).toBe(testStaff1.id);
      expect(lead?.assignmentHistory[0].assignedById).toBe(testUserOwner.id);

      // Verify ImportBatch record
      const batch = await prisma.importBatch.findUnique({
        where: { id: result.batchId },
      });
      expect(batch?.status).toBe("COMPLETED");
      expect(batch?.successCount).toBe(1);
    });

    test("applies non-destructive update strategy on existing lead without overwriting owner", async () => {
      // 1. Create original lead
      const contact = await prisma.contact.create({
        data: {
          name: "Original Buyer",
          phone: "9876588882",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "CONTACTED",
          assignedToId: testStaff1.id,
          notes: "Original priority notes",
        },
      });
      createdLeadIds.push(lead.id);

      // 2. Perform import update with UPDATE strategy
      const dupResult = {
        rowNumber: 2,
        row: {
          rowNumber: 2,
          name: "Original Buyer Updated",
          phone: "9876588882",
          normalizedPhone: "9876588882",
          budgetMax: 9500000,
          notes: "New requirement details",
          raw: {},
        },
        isDuplicateInFile: false,
        existingContact: contact,
        existingLead: {
          id: lead.id,
          stage: lead.stage,
          assignedToId: lead.assignedToId,
          assignedToName: "Test Staff Alpha",
          createdAt: lead.createdAt,
          notes: lead.notes,
        },
      };

      const result = await commitLeadImport({
        batchName: "update_strategy_batch.xlsx",
        fileSize: 2048,
        importedById: testUserOwner.id,
        validRows: [dupResult.row as any],
        duplicates: [dupResult as any],
        invalidRows: [],
        duplicateStrategy: "UPDATE",
        assignmentMode: "SINGLE_USER",
        singleAssigneeId: testStaff2.id, // Should NOT overwrite existing owner
      });

      createdBatchIds.push(result.batchId);
      expect(result.updatedLeadIds).toContain(lead.id);

      // Verify existing lead in DB
      const refreshedLead = await prisma.lead.findUnique({
        where: { id: lead.id },
      });

      // Crucial non-destructive checks:
      expect(refreshedLead?.assignedToId).toBe(testStaff1.id); // Preserved owner!
      expect(refreshedLead?.stage).toBe("CONTACTED"); // Preserved stage!
      expect(refreshedLead?.notes).toContain("Original priority notes"); // Preserved original notes!
      expect(refreshedLead?.notes).toContain("New requirement details"); // Appended new notes!
      expect(Number(refreshedLead?.budgetMax)).toBe(9500000); // Updated budget!
    });
  });

  describe("6. Phase 3.1 Security Hardening & Tamper Resistance", () => {
    test("re-validates tampered client rows and rejects malformed/corrupt phone numbers", async () => {
      // Client claims row is valid, but phone is actually malformed or empty
      const tamperedRows: any[] = [
        {
          rowNumber: 2,
          name: "Legit Name",
          phone: "not-a-valid-phone-123", // Tampered invalid phone!
          normalizedPhone: "9999999999", // Client falsely claims normalized phone
          raw: {},
        },
      ];

      const result = await commitLeadImport({
        batchName: "tampered_phone_batch.xlsx",
        fileSize: 1024,
        importedById: testUserOwner.id,
        userRole: "OWNER",
        validRows: tamperedRows,
        duplicates: [],
        invalidRows: [],
        duplicateStrategy: "SKIP",
        assignmentMode: "MANUAL",
      });

      createdBatchIds.push(result.batchId);
      // Row must be rejected and logged to errors by server revalidation!
      expect(result.createdLeadIds.length).toBe(0);
      expect(result.errorCount).toBe(1);

      const errorRows = await prisma.importRowError.findMany({
        where: { batchId: result.batchId },
      });
      expect(errorRows.length).toBe(1);
      expect(errorRows[0].field).toBe("phone");
      expect(errorRows[0].errorMessage).toContain("Invalid or missing phone number");
    });

    test("blocks DNC bypass attempt even if client omits duplicate or claims row is clean", async () => {
      const dncPhone = "9876577777";
      // Create a DNC contact in database
      const dncContact = await prisma.contact.create({
        data: {
          name: "Strict DNC Contact",
          phone: dncPhone,
          type: "BUYER",
          doNotCall: true,
        },
      });
      createdContactIds.push(dncContact.id);

      // Client attempts to sneak this through by claiming empty duplicates array
      const maliciousPayloadRows: any[] = [
        {
          rowNumber: 2,
          name: "Strict DNC Contact",
          phone: dncPhone,
          raw: {},
        },
      ];

      const result = await commitLeadImport({
        batchName: "dnc_bypass_attempt.xlsx",
        fileSize: 1024,
        importedById: testUserOwner.id,
        userRole: "OWNER",
        validRows: maliciousPayloadRows,
        duplicates: [], // Client maliciously claims no duplicates exist!
        invalidRows: [],
        duplicateStrategy: "SKIP",
        assignmentMode: "SINGLE_USER",
        singleAssigneeId: testStaff1.id,
      });

      createdBatchIds.push(result.batchId);
      // Server must query DB directly, detect DNC, and block creation/assignment!
      expect(result.createdLeadIds.length).toBe(0);
      expect(result.errorCount).toBe(1);

      const errorRows = await prisma.importRowError.findMany({
        where: { batchId: result.batchId },
      });
      expect(errorRows.some((e) => e.field === "doNotCall")).toBe(true);
      expect(errorRows[0].errorMessage).toContain("Do Not Call (DNC)");
    });

    test("rejects assignment to inactive or unauthorized staff members", async () => {
      // Create an inactive staff user
      const inactiveUser = await prisma.user.create({
        data: {
          email: "inactive_user_p3@agency.com",
          name: "Inactive Former Staff",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "INACTIVE",
        },
      });

      const validRows: any[] = [
        {
          rowNumber: 2,
          name: "Assignment Security Test",
          phone: "9876566666",
          raw: {},
        },
      ];

      await expect(
        commitLeadImport({
          batchName: "unauthorized_assignee.xlsx",
          fileSize: 1024,
          importedById: testUserOwner.id,
          userRole: "OWNER",
          validRows,
          duplicates: [],
          invalidRows: [],
          duplicateStrategy: "SKIP",
          assignmentMode: "SINGLE_USER",
          singleAssigneeId: inactiveUser.id, // Inactive user!
        })
      ).rejects.toThrow("Selected staff member is inactive, ineligible, or does not exist.");

      // Cleanup inactive user
      await prisma.user.delete({ where: { id: inactiveUser.id } });
    });

    test("strictly prevents unauthorized roles from performing staff assignment via import", async () => {
      const validRows: any[] = [
        {
          rowNumber: 2,
          name: "Role Check Buyer",
          phone: "9876555555",
          raw: {},
        },
      ];

      // CALLING_EXECUTIVE does not have permission to assign leads
      await expect(
        commitLeadImport({
          batchName: "role_violation.xlsx",
          fileSize: 1024,
          importedById: testStaff1.id,
          userRole: "CALLING_EXECUTIVE",
          validRows,
          duplicates: [],
          invalidRows: [],
          duplicateStrategy: "SKIP",
          assignmentMode: "SINGLE_USER",
          singleAssigneeId: testStaff2.id,
        })
      ).rejects.toThrow("FORBIDDEN: Role 'CALLING_EXECUTIVE' lacks permission to assign leads.");
    });
  });
});
