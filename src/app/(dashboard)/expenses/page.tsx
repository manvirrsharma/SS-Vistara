import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/StatusBadge";
import { ExpenseManagerClient } from "./ExpenseManagerClient";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { redirect } from "next/navigation";

export default async function ExpensesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (!hasPermission(user.role, "expenses", "view")) {
    return (
      <div className="p-8 text-center bg-white border border-[#E7E5DE] rounded">
        <h3 className="text-sm font-medium text-[#111210]">Access Denied</h3>
        <p className="text-xs text-[#4B4D46] mt-1">
          Your role ({user.role}) does not have permission to access expense records.
        </p>
      </div>
    );
  }

  const scope = getResourceScope(user.role, "expenses", "view");
  const where: any = {};
  if (scope === "ASSIGNED_ONLY") {
    where.createdById = user.id;
  }

  const [expenses, properties, deals, projects, categories, staffUsers] = await Promise.all([
    prisma.expense.findMany({
      where,
      orderBy: { date: "desc" },
      include: {
        createdBy: { select: { id: true, name: true } },
        property: {
          select: {
            id: true,
            name: true,
            projectId: true,
            project: { select: { id: true, name: true, code: true } },
          },
        },
      },
    }),
    prisma.property.findMany({
      select: { id: true, name: true, projectId: true },
      take: 100,
    }),
    prisma.deal.findMany({
      select: { id: true, property: { select: { name: true } } },
      take: 100,
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.expenseCategory.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    scope === "ALL"
      ? prisma.user.findMany({
          where: { status: "ACTIVE" },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const canExport = hasPermission(user.role, "export", "export");

  // Format expenses for client serialization (convert Decimal to number)
  const serializedExpenses = expenses.map((e) => ({
    ...e,
    amount: Number(e.amount),
    date: e.date.toISOString(),
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agency Operational Expenses"
        subtitle="Marketing signboards, hoardings, client travel allowance, project promotion and legal verification costs"
        actions={
          <div className="flex items-center gap-4 text-right">
            <div>
              <span className="text-[11px] text-[#4B4D46] block">Total Incurred</span>
              <span className="text-sm font-medium tabular-nums text-[#A5423B]">
                {formatCurrency(totalExpenses)}
              </span>
            </div>
            {canExport && (
              <a
                href="/api/reports/export-csv?type=expenses"
                download
                className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#111210] bg-white hover:bg-[#FAF9F5] border border-[#E7E5DE] rounded transition-colors"
              >
                Export CSV
              </a>
            )}
          </div>
        }
      />

      <ExpenseManagerClient
        initialExpenses={serializedExpenses}
        properties={properties}
        deals={deals}
        projects={projects}
        categories={categories}
        staffUsers={staffUsers}
        currentUser={user}
        userScope={scope}
      />
    </div>
  );
}
