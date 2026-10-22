import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/StatusBadge";
import { Download } from "lucide-react";

export default async function ReportsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  // 1. Deals by stage
  const dealsByStage = await prisma.deal.groupBy({
    by: ["status"],
    _count: { id: true },
    _sum: {
      askingPrice: true,
      agreedPrice: true,
      expectedCommission: true,
      commissionReceived: true,
    },
  });

  // 2. Leads by stage
  const leadsByStage = await prisma.lead.groupBy({
    by: ["stage"],
    _count: { id: true },
  });

  // 3. Rent Collections Total
  const allRentCollections = await prisma.rentCollection.findMany({
    select: { amountPaid: true },
  });
  const totalRentCollected = allRentCollections.reduce((sum, c) => sum + Number(c.amountPaid), 0);

  // 4. Actual Commission Earned
  const totalCommissionEarned = dealsByStage
    .filter((d) => d.status === "CLOSED" || d.status === "BOOKED")
    .reduce((sum, d) => sum + Number(d._sum.commissionReceived || 0), 0);

  // 5. Expenses by Category
  const expensesByCategory = await prisma.expense.groupBy({
    by: ["category"],
    _sum: { amount: true },
    _count: { id: true },
  });
  const totalExpenses = expensesByCategory.reduce((sum, e) => sum + Number(e._sum.amount || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Reports & Accounting"
        subtitle="Commission earnings, rental collections, deal pipeline stages and categorized expenses"
        actions={
          <a
            href="/api/reports/export-csv"
            download
            className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-[#111210] bg-white hover:bg-[#FAF9F5] border border-[#E7E5DE] rounded transition-colors"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-[#4B4D46]" />
            Export Summary (CSV)
          </a>
        }
      />

      {/* 3 Calm Financial Metric Strips */}
      <div className="bg-white border border-[#E7E5DE] rounded divide-y sm:divide-y-0 sm:divide-x divide-[#E7E5DE] grid grid-cols-1 sm:grid-cols-3">
        <div className="p-4 sm:p-5">
          <div className="text-[12px] text-[#4B4D46]">Agency Commission Received</div>
          <div className="text-2xl font-normal text-[#111210] mt-1 tabular-nums">
            {formatCurrency(totalCommissionEarned)}
          </div>
          <div className="text-[11px] text-[#63655D] mt-0.5">
            Excludes gross property transaction volume
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-[12px] text-[#4B4D46]">Total Rent Collected</div>
          <div className="text-2xl font-normal text-[#111210] mt-1 tabular-nums">
            {formatCurrency(totalRentCollected)}
          </div>
          <div className="text-[11px] text-[#63655D] mt-0.5">
            Across all managed properties
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-[12px] text-[#4B4D46]">Operational Expenses</div>
          <div className="text-2xl font-normal text-[#111210] mt-1 tabular-nums">
            {formatCurrency(totalExpenses)}
          </div>
          <div className="text-[11px] text-[#63655D] mt-0.5">
            Marketing, legal, travel & office overhead
          </div>
        </div>
      </div>

      {/* Deal Pipeline Stage Analysis */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="px-5 py-3 border-b border-[#E7E5DE]">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
            Deal Pipeline Stage Analysis
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Stage</th>
                <th className="py-2.5 px-4 font-medium">Count</th>
                <th className="py-2.5 px-4 font-medium text-right">Volume Value</th>
                <th className="py-2.5 px-4 font-medium text-right">Expected Commission</th>
                <th className="py-2.5 px-4 font-medium text-right">Commission Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {dealsByStage.map((d) => (
                <tr key={d.status} className="hover:bg-[#FAF9F5]">
                  <td className="py-3 px-4 font-medium text-[#111210]">{d.status}</td>
                  <td className="py-3 px-4 text-[#4B4D46]">{d._count.id}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#4B4D46]">
                    {formatCurrency(Number(d._sum.agreedPrice || d._sum.askingPrice || 0))}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#986C2D]">
                    {formatCurrency(Number(d._sum.expectedCommission || 0))}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#405B48] font-medium">
                    {formatCurrency(Number(d._sum.commissionReceived || 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grid: Leads by Status & Expenses by Category */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leads by Funnel Stage */}
        <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E7E5DE]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Leads by Funnel Stage
            </h3>
          </div>
          <div className="divide-y divide-[#E7E5DE]">
            {leadsByStage.map((l) => (
              <div key={l.stage} className="px-5 py-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[#111210]">{l.stage.replace(/_/g, " ")}</span>
                <span className="text-[#4B4D46]">{l._count?.id || 0} inquiries</span>
              </div>
            ))}
          </div>
        </div>

        {/* Expenses by Category */}
        <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E7E5DE]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Expenses by Category
            </h3>
          </div>
          <div className="divide-y divide-[#E7E5DE]">
            {expensesByCategory.map((exp) => (
              <div key={exp.category} className="px-5 py-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[#111210]">{exp.category}</span>
                <span className="text-[#A5423B] tabular-nums font-medium">
                  {formatCurrency(Number(exp._sum.amount))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
