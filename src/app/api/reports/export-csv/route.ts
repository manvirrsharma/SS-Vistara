import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { formatCsvRow } from "@/lib/reports/csvSanitizer";
import { getExpensesScoped } from "@/lib/expenses/expenseService";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    // 1. Verify explicit export permission
    if (!hasPermission(user.role, "export", "export")) {
      return NextResponse.json(
        { error: "FORBIDDEN: You do not have permission to export CSV reports." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "summary"; // 'summary' | 'expenses' | 'sample_template'

    // 1b. Sample Lead Import Template Download
    if (type === "sample_template") {
      const templateCsv =
        "Visit Date,Flat / Plot,Name,Mobile Number,Budget,Requirement & Remark,Project,Lead Source,City,Profession,Enquiry Date\n" +
        "07-11-2026,3 BHK,Khune,+91 8390232383,7000000,70 लाखांमध्ये संपर्क येणार असे बोलले आहे,Padmanabha Residency,Facebook,Nanded,JOB,18-10-2026\n" +
        "07-11-2026,3 BHK,Ratnakar Phulari,+91 9881547440,8500000,Final 2nd floor almost closed,Padmanabha Residency,Shivani Kautha,Nanded,Teacher,30-10-2026\n" +
        "08-11-2026,2 BHK,Prashant Ramesh Suryakar,+91 7276761173,5500000,मी आणि माझी wife येणार आहे,Vedant Nagar,Shruti FB,Nanded,Business,25-10-2026\n";

      return new NextResponse(templateCsv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="leads_import_template.csv"',
        },
      });
    }

    // 2. Dedicated Expense CSV Export with Scoping Enforcement
    if (type === "expenses") {
      // Re-check expense view permissions and apply centralized scoping
      if (!hasPermission(user.role, "expenses", "view")) {
        return NextResponse.json(
          { error: "FORBIDDEN: Insufficient permissions to view and export expenses." },
          { status: 403 }
        );
      }

      // Query expenses via the same scoped service logic used by the expenses API
      // Note: If user is ASSIGNED_ONLY, getExpensesScoped automatically locks to user.id
      // and ignores any client-supplied createdById filter that attempts to broaden access.
      const expenses = await getExpensesScoped(user, {
        startDate: searchParams.get("startDate"),
        endDate: searchParams.get("endDate"),
        category: searchParams.get("category"),
        propertyId: searchParams.get("propertyId"),
        projectId: searchParams.get("projectId"),
        createdById: searchParams.get("createdById"),
      });

      let csv = "EXPENSE_ID,DATE,CATEGORY,AMOUNT,DESCRIPTION,PROPERTY,PROJECT,RECORDED_BY,STATUS\n";

      expenses.forEach((e: any) => {
        const propName = e.property?.name || "-";
        const projName = e.property?.project?.name || "-";
        const desc = e.description || "-";
        const recordedBy = e.createdBy?.name || "Staff";
        const dateStr = e.date instanceof Date ? e.date.toISOString().split("T")[0] : String(e.date).split("T")[0];

        csv += formatCsvRow([
          e.id,
          dateStr,
          e.category,
          Number(e.amount),
          desc,
          propName,
          projName,
          recordedBy,
          e.status || "APPROVED",
        ]);
      });

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="expenses_export_${new Date().toISOString().split("T")[0]}.csv"`,
        },
      });
    }

    // 3. Default: Comprehensive Agency Summary Export
    // Ensure scoping is respected across data types
    const leadScope = getResourceScope(user.role, "leads", "view");
    const dealScope = getResourceScope(user.role, "deals", "view");
    const expenseScope = getResourceScope(user.role, "expenses", "view");

    const leadWhere: any = leadScope === "ASSIGNED_ONLY" ? { assignedToId: user.id } : {};
    const dealWhere: any = dealScope === "ASSIGNED_ONLY" ? { assignedToId: user.id } : {};
    const expenseWhere: any = expenseScope === "ASSIGNED_ONLY" ? { createdById: user.id } : {};

    const [leads, properties, deals, collections, expenses] = await Promise.all([
      hasPermission(user.role, "leads", "view")
        ? prisma.lead.findMany({
            where: leadWhere,
            include: {
              contact: { select: { name: true, phone: true } },
              assignedTo: { select: { name: true } },
              propertyInterests: { include: { property: { select: { name: true } } }, take: 1 },
            },
          })
        : Promise.resolve([]),
      hasPermission(user.role, "properties", "view")
        ? prisma.property.findMany()
        : Promise.resolve([]),
      hasPermission(user.role, "deals", "view")
        ? prisma.deal.findMany({
            where: dealWhere,
            include: { property: true, buyer: true, assignedTo: true },
          })
        : Promise.resolve([]),
      hasPermission(user.role, "financial_reports", "view")
        ? prisma.rentCollection.findMany({ include: { rentPayment: true } })
        : Promise.resolve([]),
      hasPermission(user.role, "expenses", "view")
        ? prisma.expense.findMany({ where: expenseWhere })
        : Promise.resolve([]),
    ]);

    let csv = "RECORD_TYPE,REFERENCE_ID,TITLE_OR_CONTACT,STAGE_OR_STATUS,SOURCE_OR_CATEGORY,PRICE_OR_AMOUNT,COMMISSION_OR_TOKEN,ASSIGNED_STAFF,DATE\n";

    leads.forEach((l: any) => {
      const contactInfo = `${l.contact?.name || "Unnamed"} (${l.contact?.phone || "No phone"})`;
      csv += formatCsvRow([
        "LEAD",
        l.id,
        contactInfo,
        l.stage,
        l.source,
        Number(l.budgetMax || 0),
        0,
        l.assignedTo?.name || "Unassigned",
        l.createdAt instanceof Date ? l.createdAt.toISOString() : String(l.createdAt),
      ]);
    });

    properties.forEach((p: any) => {
      csv += formatCsvRow([
        "PROPERTY",
        p.id,
        p.name,
        p.status,
        p.type,
        Number(p.askingPrice || p.monthlyRent || 0),
        0,
        "Unassigned",
        p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
      ]);
    });

    deals.forEach((d: any) => {
      const title = `${d.property?.name || "Property"} (${d.buyer?.name || "Buyer"})`;
      csv += formatCsvRow([
        "DEAL",
        d.id,
        title,
        d.status,
        d.dealType,
        Number(d.agreedPrice || d.askingPrice || 0),
        Number(d.expectedCommission || 0),
        d.assignedTo?.name || "Staff",
        d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
      ]);
    });

    collections.forEach((c: any) => {
      const periodTitle = `Period ${c.rentPayment?.periodMonth || 1}/${c.rentPayment?.periodYear || 2026}`;
      csv += formatCsvRow([
        "RENT_COLLECTION",
        c.id,
        periodTitle,
        "COMPLETED",
        c.paymentMethod,
        Number(c.amountPaid || 0),
        0,
        "Leasing Staff",
        c.paymentDate instanceof Date ? c.paymentDate.toISOString() : String(c.paymentDate),
      ]);
    });

    expenses.forEach((e: any) => {
      csv += formatCsvRow([
        "EXPENSE",
        e.id,
        e.description,
        e.status || "APPROVED",
        e.category,
        Number(e.amount || 0),
        0,
        "Operations",
        e.date instanceof Date ? e.date.toISOString() : String(e.date),
      ]);
    });

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="agency_export_${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    return NextResponse.json({ error: error.message || "Failed to generate CSV export" }, { status: 403 });
  }
}
