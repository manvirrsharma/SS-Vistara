import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/StatusBadge";
import { ExpenseManagerClient } from "./ExpenseManagerClient";

export default async function ExpensesPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [expenses, properties, deals] = await Promise.all([
    prisma.expense.findMany({
      orderBy: { date: "desc" },
      include: {
        createdBy: { select: { name: true } },
        property: { select: { id: true, name: true } },
      },
    }),
    prisma.property.findMany({
      select: { id: true, name: true },
      take: 50,
    }),
    prisma.deal.findMany({
      select: { id: true, property: { select: { name: true } } },
      take: 50,
    }),
  ]);

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agency Operational Expenses"
        subtitle="Marketing signboards, hoardings, client travel allowance and legal verification costs"
        actions={
          <div className="text-right">
            <span className="text-[11px] text-[#4B4D46] block">Total Incurred</span>
            <span className="text-sm font-medium tabular-nums text-[#A5423B]">
              {formatCurrency(totalExpenses)}
            </span>
          </div>
        }
      />

      <ExpenseManagerClient
        expenses={expenses}
        properties={properties}
        deals={deals}
        currentUser={user}
      />
    </div>
  );
}
