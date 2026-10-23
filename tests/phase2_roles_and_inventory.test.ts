import { prisma } from "../src/lib/prisma";
import {
  hasPermission,
  assertPermission,
  getResourceScope,
  isAdministrativeRole,
} from "../src/lib/permissions";
import { Role } from "@prisma/client";

describe("Phase 2: Role Permissions, Project Master & Unit Inventory Tests", () => {
  let createdProjectId: string;
  let createdUnitId: string;
  const testProjectCode = `TEST-PRJ-${Date.now()}`;

  afterAll(async () => {
    if (createdUnitId) {
      await prisma.property.delete({ where: { id: createdUnitId } }).catch(() => {});
    }
    if (createdProjectId) {
      await prisma.project.delete({ where: { id: createdProjectId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe("1. Centralized Permission Matrix & Six Roles Enforcement", () => {
    it("should allow SUPER_ADMIN and ADMIN unrestricted project and user management", () => {
      expect(hasPermission(Role.SUPER_ADMIN, "projects", "create")).toBe(true);
      expect(hasPermission(Role.SUPER_ADMIN, "staff", "manage")).toBe(true);
      expect(hasPermission(Role.SUPER_ADMIN, "financial_reports", "view")).toBe(true);
      expect(hasPermission(Role.ADMIN, "projects", "create")).toBe(true);
      expect(hasPermission(Role.ADMIN, "staff", "manage")).toBe(true);
    });

    it("should restrict SALES_MANAGER to operational view and disallow financial reports & staff deletion", () => {
      expect(hasPermission(Role.SALES_MANAGER, "projects", "view")).toBe(true);
      expect(hasPermission(Role.SALES_MANAGER, "projects", "create")).toBe(false);
      expect(hasPermission(Role.SALES_MANAGER, "leads", "assign")).toBe(true);
      expect(hasPermission(Role.SALES_MANAGER, "financial_reports", "view")).toBe(false);
      expect(hasPermission(Role.SALES_MANAGER, "staff", "manage")).toBe(false);
    });

    it("should restrict CALLING_EXECUTIVE to assigned calling leads and deny deals access", () => {
      expect(hasPermission(Role.CALLING_EXECUTIVE, "leads", "view")).toBe(true);
      expect(getResourceScope(Role.CALLING_EXECUTIVE, "leads", "view")).toBe("ASSIGNED_ONLY");
      expect(hasPermission(Role.CALLING_EXECUTIVE, "deals", "view")).toBe(false);
      expect(hasPermission(Role.CALLING_EXECUTIVE, "financial_reports", "view")).toBe(false);
      expect(hasPermission(Role.CALLING_EXECUTIVE, "integrations", "view")).toBe(false);
    });

    it("should grant SALES_PERSON deal and visit tracking on assigned scope", () => {
      expect(hasPermission(Role.SALES_PERSON, "deals", "create")).toBe(true);
      expect(getResourceScope(Role.SALES_PERSON, "deals", "view")).toBe("ASSIGNED_ONLY");
      expect(hasPermission(Role.SALES_PERSON, "site_visits", "create")).toBe(true);
      expect(hasPermission(Role.SALES_PERSON, "financial_reports", "view")).toBe(false);
      expect(hasPermission(Role.SALES_PERSON, "staff", "view")).toBe(false);
    });

    it("should give ACCOUNTS_REPORTING financial access while denying operational mutations", () => {
      expect(hasPermission(Role.ACCOUNTS_REPORTING, "financial_reports", "view")).toBe(true);
      expect(hasPermission(Role.ACCOUNTS_REPORTING, "financial_reports", "export")).toBe(true);
      expect(hasPermission(Role.ACCOUNTS_REPORTING, "expenses", "approve")).toBe(true);
      expect(hasPermission(Role.ACCOUNTS_REPORTING, "calls", "view")).toBe(false);
      expect(hasPermission(Role.ACCOUNTS_REPORTING, "leads", "create")).toBe(false);
    });

    it("should preserve legacy OWNER and STAFF backward compatibility", () => {
      expect(hasPermission(Role.OWNER, "projects", "create")).toBe(true);
      expect(hasPermission(Role.OWNER, "financial_reports", "view")).toBe(true);
      expect(isAdministrativeRole(Role.OWNER)).toBe(true);

      expect(hasPermission(Role.STAFF, "properties", "view")).toBe(true);
      expect(hasPermission(Role.STAFF, "financial_reports", "view")).toBe(false);
      expect(getResourceScope(Role.STAFF, "leads", "view")).toBe("ASSIGNED_ONLY");
    });

    it("should throw FORBIDDEN on unauthorized assertion and UNAUTHORIZED on null user", () => {
      expect(() => {
        assertPermission(null, "projects", "create");
      }).toThrow("UNAUTHORIZED");

      expect(() => {
        assertPermission({ id: "user-123", role: Role.SALES_PERSON }, "projects", "create");
      }).toThrow(/FORBIDDEN/);
    });
  });

  describe("2. Project Master Operations & Validation", () => {
    it("should create a valid project master record with all required attributes", async () => {
      const project = await prisma.project.create({
        data: {
          name: "Test Green Valley Towers",
          code: testProjectCode,
          builderName: "Green Valley Realty Pvt Ltd",
          builderPhone: "+91 99887 66554",
          builderEmail: "info@greenvalley.com",
          address: "Survey 99, Aundh-Ravet Corridor",
          locality: "Ravet",
          city: "Pune",
          state: "Maharashtra",
          pincode: "412101",
          propertyType: "BUILDING",
          configurations: ["2 BHK", "3 BHK"],
          priceMin: 6500000,
          priceMax: 9500000,
          possessionStatus: "Under Construction",
          reraNumber: "P52100099999",
          amenities: ["Swimming Pool", "Gym", "Clubhouse"],
          status: "ACTIVE",
          notes: "Exclusive marketing agreement signed for 24 months.",
        },
      });

      expect(project).toBeDefined();
      expect(project.code).toBe(testProjectCode);
      expect(project.status).toBe("ACTIVE");
      createdProjectId = project.id;
    });

    it("should prevent duplicate project codes with a unique constraint error", async () => {
      await expect(
        prisma.project.create({
          data: {
            name: "Duplicate Code Project",
            code: testProjectCode, // Same code as above
            address: "Some address",
            locality: "Ravet",
            city: "Pune",
            state: "Maharashtra",
          },
        })
      ).rejects.toThrow();
    });

    it("should retrieve project with unit counts and developer details", async () => {
      const fetched = await prisma.project.findUnique({
        where: { id: createdProjectId },
        include: { units: true },
      });
      expect(fetched).not.toBeNull();
      expect(fetched?.name).toBe("Test Green Valley Towers");
      expect(fetched?.configurations).toContain("2 BHK");
    });
  });

  describe("3. Unit Inventory Linkage & Duplicate Unit Validation", () => {
    it("should create and link a property unit to the project with floor and unitNumber", async () => {
      const unit = await prisma.property.create({
        data: {
          projectId: createdProjectId,
          name: "Flat 401, Green Valley",
          unitNumber: "401",
          floorNumber: 4,
          type: "FLAT",
          address: "Flat 401, 4th Floor, Green Valley Towers",
          locality: "Ravet",
          city: "Pune",
          state: "Maharashtra",
          area: 1100,
          areaUnit: "sq ft",
          askingPrice: 7200000,
          status: "AVAILABLE",
          exclusiveSellingActive: true,
          exclusiveAgreementStart: new Date("2026-01-01"),
          exclusiveAgreementEnd: new Date("2026-12-31"),
        },
      });

      expect(unit).toBeDefined();
      expect(unit.projectId).toBe(createdProjectId);
      expect(unit.unitNumber).toBe("401");
      expect(unit.floorNumber).toBe(4);
      createdUnitId = unit.id;
    });

    it("should detect duplicate unit numbers in the same project context", async () => {
      const existing = await prisma.property.findFirst({
        where: {
          projectId: createdProjectId,
          unitNumber: { equals: "401", mode: "insensitive" },
        },
      });
      expect(existing).not.toBeNull();
      expect(existing?.id).toBe(createdUnitId);
    });

    it("should support inventory search and filtering by project and availability", async () => {
      const projectUnits = await prisma.property.findMany({
        where: {
          projectId: createdProjectId,
          status: "AVAILABLE",
        },
      });
      expect(projectUnits.length).toBeGreaterThanOrEqual(1);
      expect(projectUnits.some((u) => u.unitNumber === "401")).toBe(true);
    });
  });
});
