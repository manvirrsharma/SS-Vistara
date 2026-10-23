import { formatCsvCell, formatCsvRow, isFormulaLike } from "../src/lib/reports/csvSanitizer";
import { getExpensesScoped } from "../src/lib/expenses/expenseService";
import { hasPermission } from "../src/lib/permissions";
import { prisma } from "../src/lib/prisma";

describe("Phase 7A.1 & 7A.2: CSV Formula Injection Defense and Export Consistency", () => {
  let adminUser: any;
  let assignedStaffUser: any;
  let testProject: any;
  let testProperty: any;
  let testBatch: any;
  let createdExpenseIds: string[] = [];
  let createdBatchIds: string[] = [];

  beforeAll(async () => {
    // 1. Setup Admin user (scope ALL)
    adminUser = await prisma.user.findFirst({
      where: { email: "admin_csv_test@agency.com" },
    });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: "admin_csv_test@agency.com",
          name: "Admin CSV Tester",
          passwordHash: "hash",
          role: "ADMIN",
          status: "ACTIVE",
        },
      });
    }

    // 2. Setup Assigned Staff user (role with ASSIGNED_ONLY expense scope)
    assignedStaffUser = await prisma.user.findFirst({
      where: { email: "assigned_staff_csv_test@agency.com" },
    });
    if (!assignedStaffUser) {
      assignedStaffUser = await prisma.user.create({
        data: {
          email: "assigned_staff_csv_test@agency.com",
          name: "Assigned Staff CSV Tester",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "ACTIVE",
        },
      });
    }

    // 3. Setup Project & Property
    testProject = await prisma.project.create({
      data: {
        name: "CSV Test Project",
        code: `CSV-${Date.now()}`,
        locality: "Indiranagar",
        city: "Bengaluru",
        state: "Karnataka",
        address: "100 Feet Road",
      },
    });

    testProperty = await prisma.property.create({
      data: {
        name: "CSV Test Property 1",
        unitNumber: "U-1",
        type: "FLAT",
        status: "AVAILABLE",
        projectId: testProject.id,
        askingPrice: 5000000,
        address: "1st Floor",
        locality: "Indiranagar",
        city: "Bengaluru",
        state: "Karnataka",
      },
    });

    // 4. Create an expense under adminUser
    const expAdmin = await prisma.expense.create({
      data: {
        category: "Marketing & Advertising",
        amount: 25000,
        date: new Date("2026-10-23"),
        description: "=cmd|' /C calc'!A0 Dangerous Formula",
        propertyId: testProperty.id,
        createdById: adminUser.id,
      },
    });
    createdExpenseIds.push(expAdmin.id);

    // 5. Create an expense under assignedStaffUser
    const expStaff = await prisma.expense.create({
      data: {
        category: "Fuel & Client Travel Allowance",
        amount: 850,
        date: new Date("2026-10-23"),
        description: "@SUM(1+1) Another Formula Injection",
        propertyId: testProperty.id,
        createdById: assignedStaffUser.id,
      },
    });
    createdExpenseIds.push(expStaff.id);

    // 6. Create an Import Batch with formula-injection error entries for Phase 7A.2 testing
    testBatch = await prisma.importBatch.create({
      data: {
        fileName: "malicious_leads.xlsx",
        fileSize: 2048,
        totalRows: 3,
        errorCount: 3,
        importedById: adminUser.id,
        status: "COMPLETED",
        errors: {
          create: [
            {
              rowNumber: 1,
              field: "=FIELD()",
              errorMessage: "@SUM(1+1) Error In Formula",
              rawRowData: { note: "+cmd|' /C calc'" },
            },
            {
              rowNumber: 2,
              field: "phone",
              errorMessage: "Invalid phone with embedded \"quotes\", commas, and\nnewlines",
              rawRowData: { phone: "123, 456" },
            },
            {
              rowNumber: 3,
              field: "budget",
              errorMessage: "-10% discount syntax error",
              rawRowData: { budget: 50000 },
            },
          ],
        },
      },
      include: { errors: true },
    });
    createdBatchIds.push(testBatch.id);
  });

  afterAll(async () => {
    if (createdExpenseIds.length > 0) {
      await prisma.expense.deleteMany({
        where: { id: { in: createdExpenseIds } },
      });
    }
    if (createdBatchIds.length > 0) {
      await prisma.importBatch.deleteMany({
        where: { id: { in: createdBatchIds } },
      });
    }
    if (testProperty) {
      await prisma.property.delete({ where: { id: testProperty.id } }).catch(() => {});
    }
    if (testProject) {
      await prisma.project.delete({ where: { id: testProject.id } }).catch(() => {});
    }
    await prisma.user.deleteMany({
      where: {
        email: {
          in: ["admin_csv_test@agency.com", "assigned_staff_csv_test@agency.com"],
        },
      },
    });
  });

  describe("1. CSV Formula-Injection Protection Unit Tests", () => {
    it("should detect formula prefixes =, +, -, @", () => {
      expect(isFormulaLike("=SUM(A1:A10)")).toBe(true);
      expect(isFormulaLike("+cmd|' /C calc'")).toBe(true);
      expect(isFormulaLike("-2+3")).toBe(true);
      expect(isFormulaLike("@HYPERLINK('http://evil.com')")).toBe(true);
    });

    it("should detect formula prefixes preceded by whitespace, tabs, or control characters", () => {
      expect(isFormulaLike("   =1+1")).toBe(true);
      expect(isFormulaLike("\t+2+2")).toBe(true);
      expect(isFormulaLike("\r\n@SUM()")).toBe(true);
      expect(isFormulaLike(" \x00 -cmd")).toBe(true);
    });

    it("should sanitize formula-like text values by prefixing with single quote and quoting with double quotes", () => {
      expect(formatCsvCell("=1+1")).toBe("\"'=1+1\"");
      expect(formatCsvCell("+cmd|' /C calc'")).toBe("\"'+cmd|' /C calc'\"");
      expect(formatCsvCell("   @malicious")).toBe("\"'   @malicious\"");
      expect(formatCsvCell("\t=DANGEROUS()")).toBe("\"'\t=DANGEROUS()\"");
    });

    it("should properly escape double quotes, commas, and embedded newlines per RFC-4180", () => {
      // Embedded double quotes doubled: "He said "Hello"" -> ""He said ""Hello""""
      expect(formatCsvCell('He said "Hello"')).toBe('"He said ""Hello"""');

      // Embedded commas
      expect(formatCsvCell("Bangalore, Karnataka")).toBe('"Bangalore, Karnataka"');

      // Embedded newlines
      expect(formatCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
    });

    it("should preserve legitimate positive and negative numeric values without corrupting them into text", () => {
      expect(formatCsvCell(15000)).toBe("15000");
      expect(formatCsvCell(-250.75)).toBe("-250.75");
      expect(formatCsvCell(0)).toBe("0");

      // Valid numeric strings
      expect(formatCsvCell("15000")).toBe("15000");
      expect(formatCsvCell("-250.75")).toBe("-250.75");
    });

    it("should format a full CSV row cleanly", () => {
      const row = formatCsvRow([
        "EXP-001",
        "2026-10-23",
        "Marketing",
        -1250.50,
        '=HYPERLINK("http://attacker.com")',
        'Tower A, "Horizon"',
      ]);

      expect(row).toBe(
        `"EXP-001","2026-10-23","Marketing",-1250.5,"'=HYPERLINK(""http://attacker.com"")","Tower A, ""Horizon"""\n`
      );
    });
  });

  describe("2. Expense Export Scoping and Tamper Resistance", () => {
    it("should allow ALL-scope user (ADMIN) to query all expenses across all creators", async () => {
      const expenses = await getExpensesScoped(adminUser);
      const hasAdminExp = expenses.some((e: any) => e.createdById === adminUser.id);
      const hasStaffExp = expenses.some((e: any) => e.createdById === assignedStaffUser.id);

      expect(hasAdminExp).toBe(true);
      expect(hasStaffExp).toBe(true);
    });

    it("should strictly scope ASSIGNED_ONLY user to their own created expenses", async () => {
      const expenses = await getExpensesScoped(assignedStaffUser);
      const hasAdminExp = expenses.some((e: any) => e.createdById === adminUser.id);
      const hasStaffExp = expenses.some((e: any) => e.createdById === assignedStaffUser.id);

      expect(hasAdminExp).toBe(false);
      expect(hasStaffExp).toBe(true);
    });

    it("should prevent ASSIGNED_ONLY user from broadening scope via crafted createdById query filter", async () => {
      const craftedFilters = {
        createdById: adminUser.id,
      };

      const expenses = await getExpensesScoped(assignedStaffUser, craftedFilters);
      const hasAdminExp = expenses.some((e: any) => e.createdById === adminUser.id);
      expect(hasAdminExp).toBe(false);

      expenses.forEach((e: any) => {
        expect(e.createdById).toBe(assignedStaffUser.id);
      });
    });

    it("should verify that unauthorized roles cannot export", () => {
      expect(hasPermission(assignedStaffUser.role, "export", "export")).toBe(false);
      expect(hasPermission(adminUser.role, "export", "export")).toBe(true);
    });
  });

  describe("3. Lead Import Batch Error Export Sanitization (Phase 7A.2 Closure)", () => {
    it("should format batch errors with formatCsvRow, preserving numbers and neutralizing formulas", async () => {
      const batchWithErrors = await prisma.importBatch.findUnique({
        where: { id: testBatch.id },
        include: { errors: { orderBy: { rowNumber: "asc" } } },
      });

      expect(batchWithErrors).not.toBeNull();
      const headers = ["Row Number", "Failed Field", "Error Reason", "Raw Row Data Summary"];
      let csv = formatCsvRow(headers);

      for (const err of batchWithErrors!.errors) {
        const rowNum = Number(err.rowNumber);
        const field = err.field || "general";
        const reason = err.errorMessage;
        const rawSummary = err.rawRowData ? JSON.stringify(err.rawRowData) : "";
        csv += formatCsvRow([rowNum, field, reason, rawSummary]);
      }

      // Check header line
      expect(csv).toContain('"Row Number","Failed Field","Error Reason","Raw Row Data Summary"\n');

      // Check row 1: Row Number is pure number 1, formula field neutralized
      expect(csv).toContain('1,"\'=FIELD()","\'@SUM(1+1) Error In Formula"');

      // Check row 2: embedded quotes doubled and newlines encapsulated
      expect(csv).toContain('2,"phone","Invalid phone with embedded ""quotes"", commas, and\nnewlines"');

      // Check row 3: non-numeric string beginning with - is neutralized
      expect(csv).toContain('3,"budget","\'-10% discount syntax error"');
    });

    it("should ensure unauthorized roles cannot download import errors", () => {
      // CALLING_EXECUTIVE does not have import:create or operational_reports:view
      const canDownloadCalling =
        hasPermission("CALLING_EXECUTIVE", "import", "create") ||
        hasPermission("CALLING_EXECUTIVE", "operational_reports", "view");
      expect(canDownloadCalling).toBe(false);

      // ADMIN has full rights
      const canDownloadAdmin =
        hasPermission("ADMIN", "import", "create") ||
        hasPermission("ADMIN", "operational_reports", "view");
      expect(canDownloadAdmin).toBe(true);
    });
  });
});
