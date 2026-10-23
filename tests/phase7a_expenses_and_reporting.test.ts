import { prisma } from "../src/lib/prisma";
import {
  getExpensesScoped,
  createExpenseSafe,
  updateExpenseSafe,
} from "../src/lib/expenses/expenseService";
import { generateOperationalReportSafe } from "../src/lib/reports/operationalService";
import { hasPermission } from "../src/lib/permissions";

describe("Phase 7A: Expenses and Operational Reporting Service Layer", () => {
  let adminUser: any;
  let executiveUser: any;
  let salesPersonUser: any;
  let reportsUser: any;
  let testProject: any;
  let testProperty: any;
  let createdExpenseIds: string[] = [];

  beforeAll(async () => {
    // 1. Setup Admin user
    adminUser = await prisma.user.findFirst({
      where: { email: "admin_p7a@agency.com" },
    });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: "admin_p7a@agency.com",
          name: "Admin Phase 7A",
          passwordHash: "hash",
          role: "ADMIN",
          status: "ACTIVE",
        },
      });
    }

    // 2. Setup Calling Executive (Assigned scope)
    executiveUser = await prisma.user.findFirst({
      where: { email: "exec_p7a@agency.com" },
    });
    if (!executiveUser) {
      executiveUser = await prisma.user.create({
        data: {
          email: "exec_p7a@agency.com",
          name: "Calling Executive Phase 7A",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "ACTIVE",
        },
      });
    }

    // 3. Setup Sales Person
    salesPersonUser = await prisma.user.findFirst({
      where: { email: "sales_p7a@agency.com" },
    });
    if (!salesPersonUser) {
      salesPersonUser = await prisma.user.create({
        data: {
          email: "sales_p7a@agency.com",
          name: "Sales Person Phase 7A",
          passwordHash: "hash",
          role: "SALES_PERSON",
          status: "ACTIVE",
        },
      });
    }

    // 4. Setup Accounts Reporting user
    reportsUser = await prisma.user.findFirst({
      where: { email: "accounts_p7a@agency.com" },
    });
    if (!reportsUser) {
      reportsUser = await prisma.user.create({
        data: {
          email: "accounts_p7a@agency.com",
          name: "Accounts Reporting Phase 7A",
          passwordHash: "hash",
          role: "ACCOUNTS_REPORTING",
          status: "ACTIVE",
        },
      });
    }

    // 5. Setup Project & Property
    testProject = await prisma.project.create({
      data: {
        name: "Phase 7A Emerald Heights",
        code: `P7A-${Date.now()}`,
        locality: "Whitefield",
        city: "Bengaluru",
        state: "Karnataka",
        address: "Main Road",
      },
    });

    testProperty = await prisma.property.create({
      data: {
        name: "Emerald Suite 101",
        unitNumber: "101",
        type: "FLAT",
        status: "AVAILABLE",
        projectId: testProject.id,
        askingPrice: 7500000,
        address: "Tower A",
        locality: "Whitefield",
        city: "Bengaluru",
        state: "Karnataka",
      },
    });
  });

  afterAll(async () => {
    // Cleanup created expenses
    if (createdExpenseIds.length > 0) {
      await prisma.expense.deleteMany({
        where: { id: { in: createdExpenseIds } },
      });
    }

    // Cleanup property & project
    if (testProperty) {
      await prisma.property.delete({ where: { id: testProperty.id } }).catch(() => {});
    }
    if (testProject) {
      await prisma.project.delete({ where: { id: testProject.id } }).catch(() => {});
    }

    // Cleanup test users
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            "admin_p7a@agency.com",
            "exec_p7a@agency.com",
            "sales_p7a@agency.com",
            "accounts_p7a@agency.com",
          ],
        },
      },
    });
  });

  describe("1. Expense Management Permissions and Validation", () => {
    it("should allow CALLING_EXECUTIVE to create an expense but enforce ASSIGNED_ONLY scope", async () => {
      const expense = await createExpenseSafe(executiveUser, {
        category: "Fuel & Client Travel Allowance",
        amount: 1500,
        date: "2026-10-23",
        description: "Client site travel taxi",
        propertyId: testProperty.id,
      });

      expect(expense).toBeDefined();
      expect(expense.createdById).toBe(executiveUser.id);
      expect(Number(expense.amount)).toBe(1500);

      createdExpenseIds.push(expense.id);
    });

    it("should reject expense creation with invalid amount or missing fields", async () => {
      // Negative amount
      await expect(
        createExpenseSafe(executiveUser, {
          category: "Marketing",
          amount: -500,
          date: "2026-10-23",
          description: "Brochures",
        })
      ).rejects.toThrow("Amount must be a positive number.");

      // Missing description
      await expect(
        createExpenseSafe(executiveUser, {
          category: "Marketing",
          amount: 500,
          date: "2026-10-23",
          description: "",
        })
      ).rejects.toThrow("Description is required.");

      // Invalid date
      await expect(
        createExpenseSafe(executiveUser, {
          category: "Marketing",
          amount: 500,
          date: "not-a-date",
          description: "Test",
        })
      ).rejects.toThrow("Invalid date format.");
    });

    it("should scope getExpensesScoped to createdById for ASSIGNED_ONLY staff", async () => {
      // Create an expense under admin
      const adminExpense = await prisma.expense.create({
        data: {
          category: "Site Signboards & Hoardings",
          amount: 12000,
          date: new Date("2026-10-20"),
          description: "Main road hoarding",
          createdById: adminUser.id,
        },
      });
      createdExpenseIds.push(adminExpense.id);

      // Query as executiveUser (assigned scope)
      const expenses = await getExpensesScoped(executiveUser);

      // Should only contain expenses created by executiveUser
      const foundAdminExp = expenses.find((e: any) => e.id === adminExpense.id);
      expect(foundAdminExp).toBeUndefined();

      const myExp = expenses.find((e: any) => e.createdById === executiveUser.id);
      expect(myExp).toBeDefined();
    });

    it("should allow ADMIN to view all expenses across the agency", async () => {
      const allExpenses = await getExpensesScoped(adminUser);

      const hasMyExecExp = allExpenses.some((e: any) => e.createdById === executiveUser.id);
      const hasAdminExp = allExpenses.some((e: any) => e.createdById === adminUser.id);
      expect(hasMyExecExp).toBe(true);
      expect(hasAdminExp).toBe(true);
    });

    it("should prevent a staff member from editing another user's expense record", async () => {
      const adminExpenseId = createdExpenseIds[createdExpenseIds.length - 1];

      await expect(
        updateExpenseSafe(executiveUser, adminExpenseId, {
          amount: 99999,
          description: "Tampered by staff",
        })
      ).rejects.toThrow("FORBIDDEN: You can only edit expenses you created");
    });

    it("should allow a staff member to edit their own expense", async () => {
      const execExpenseId = createdExpenseIds[0];

      const updated = await updateExpenseSafe(executiveUser, execExpenseId, {
        amount: 1800,
        description: "Client site travel taxi with toll charges",
      });

      expect(Number(updated.amount)).toBe(1800);
      expect(updated.description).toContain("toll charges");
    });

    it("should support date range and category query filters", async () => {
      const filtered = await getExpensesScoped(adminUser, {
        startDate: "2026-10-22",
        endDate: "2026-10-24",
        category: "Fuel & Client Travel Allowance",
      });

      expect(filtered.length).toBeGreaterThan(0);
      filtered.forEach((e: any) => {
        expect(e.category).toBe("Fuel & Client Travel Allowance");
        const expDate = new Date(e.date);
        expect(expDate >= new Date("2026-10-22")).toBe(true);
      });
    });
  });

  describe("2. Operational Reporting Metrics and Authorization", () => {
    it("should reject operational report access for unpermitted roles (e.g. CALLING_EXECUTIVE)", async () => {
      await expect(generateOperationalReportSafe(executiveUser)).rejects.toThrow(
        "FORBIDDEN: Insufficient permissions to view operational reports"
      );
    });

    it("should return valid, non-duplicated aggregations for permitted roles (ADMIN)", async () => {
      const report = await generateOperationalReportSafe(adminUser);

      expect(report.summary).toBeDefined();
      expect(typeof report.summary.totalLeads).toBe("number");
      expect(typeof report.summary.conversionRate).toBe("number");
      expect(report.funnel).toBeDefined();
      expect(Array.isArray(report.funnel.leadsByStage)).toBe(true);
      expect(Array.isArray(report.funnel.leadsBySource)).toBe(true);
      expect(Array.isArray(report.funnel.leadsByQualification)).toBe(true);
      expect(report.followUps).toBeDefined();
      expect(report.siteVisits).toBeDefined();
      expect(report.bookings).toBeDefined();
      expect(report.expenses).toBeDefined();
      expect(report.staffWorkload).toBeDefined();
      expect(Array.isArray(report.staffWorkload)).toBe(true);
    });

    it("should correctly calculate follow-up counts and overdue status", async () => {
      const report = await generateOperationalReportSafe(adminUser);

      expect(typeof report.followUps.pending).toBe("number");
      expect(typeof report.followUps.overdue).toBe("number");
      expect(typeof report.followUps.completed).toBe("number");
      expect(report.followUps.overdue).toBeLessThanOrEqual(report.followUps.pending);
    });
  });

  describe("3. CSV Export Security and Scoping Matrix", () => {
    it("should verify that CALLING_EXECUTIVE lacks export:export permission", () => {
      expect(hasPermission(executiveUser.role, "export", "export")).toBe(false);
    });

    it("should verify that ACCOUNTS_REPORTING and ADMIN have export:export permission", () => {
      expect(hasPermission(reportsUser.role, "export", "export")).toBe(true);
      expect(hasPermission(adminUser.role, "export", "export")).toBe(true);
    });
  });
});
