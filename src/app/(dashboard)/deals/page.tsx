import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getResourceScope } from "@/lib/permissions";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PageHeader } from "@/components/StatusBadge";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

interface DealsPageProps {
  searchParams: Promise<{
    status?: string;
    type?: string;
  }>;
}

export default async function DealsPage({ searchParams }: DealsPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolved = await searchParams;
  const statusFilter = resolved.status || "ALL";
  const typeFilter = resolved.type || "ALL";

  const scope = getResourceScope(user.role, "deals", "view");
  const whereClause: any = {};

  if (scope === "ASSIGNED_ONLY") {
    whereClause.assignedToId = user.id;
  }

  if (statusFilter !== "ALL") {
    whereClause.status = statusFilter;
  }

  if (typeFilter !== "ALL") {
    whereClause.dealType = typeFilter;
  }

  const deals = await prisma.deal.findMany({
    where: whereClause,
    orderBy: { updatedAt: "desc" },
    include: {
      property: true,
      buyer: true,
      assignedTo: { select: { name: true } },
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Deals & Sales Pipeline"
        subtitle="Exclusive flat sales, land brokerage negotiations, token bookings and commissions"
        actions={
          <Link
            href="/contacts"
            className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded transition-colors"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            New Deal from Contact
          </Link>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white border border-[#E7E5DE] rounded p-3 flex flex-wrap gap-2.5 items-center justify-between">
        <form className="flex flex-wrap items-center gap-2" method="GET">
          <select
            name="status"
            defaultValue={statusFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Stages</option>
            <option value="ENQUIRY">Enquiry</option>
            <option value="SITE_VISIT">Site Visit</option>
            <option value="NEGOTIATION">Negotiation</option>
            <option value="BOOKED">Booked</option>
            <option value="CLOSED">Closed (Completed)</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            name="type"
            defaultValue={typeFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Deal Types</option>
            <option value="FLAT_SALE">Flat Sales</option>
            <option value="LAND_SALE">Land Brokerage</option>
          </select>

          <button
            type="submit"
            className="px-3 py-1.5 bg-[#F2F0EB] hover:bg-[#E7E5DE] text-xs font-medium rounded text-[#111210] transition cursor-pointer"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Deals Compact Table */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Property</th>
                <th className="py-2.5 px-4 font-medium">Buyer</th>
                <th className="py-2.5 px-4 font-medium">Stage</th>
                <th className="py-2.5 px-4 font-medium text-right">Agreed / Asking</th>
                <th className="py-2.5 px-4 font-medium text-right">Commission</th>
                <th className="py-2.5 px-4 font-medium">Assigned Staff</th>
                <th className="py-2.5 px-4 font-medium text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {deals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#4B4D46]">
                    No deals match the selected criteria.
                  </td>
                </tr>
              ) : (
                deals.map((deal) => (
                  <tr
                    key={deal.id}
                    className="hover:bg-[#FAF9F5] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-medium text-[#111210]">
                      <Link
                        href={`/deals/${deal.id}`}
                        className="hover:text-[#405B48]"
                      >
                        {deal.property.name}
                      </Link>
                      <div className="text-[11px] text-[#4B4D46]">
                        {deal.dealType.replace("_", " ")}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46]">
                      <div className="text-[#111210] font-medium">{deal.buyer.name}</div>
                      <div className="text-[11px] text-[#63655D]">{deal.buyer.phone}</div>
                    </td>

                    <td className="py-3 px-4">
                      <StatusBadge status={deal.status} />
                    </td>

                    <td className="py-3 px-4 text-right tabular-nums text-[#111210] font-medium">
                      {deal.agreedPrice
                        ? formatCurrency(Number(deal.agreedPrice))
                        : formatCurrency(Number(deal.askingPrice))}
                      {deal.tokenAmount && (
                        <div className="text-[11px] text-[#4B4D46]">
                          Token: {formatCurrency(Number(deal.tokenAmount))}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right tabular-nums text-[#4B4D46]">
                      {deal.commissionReceived ? (
                        <span className="text-[#405B48] font-medium">
                          {formatCurrency(Number(deal.commissionReceived))} rec'd
                        </span>
                      ) : deal.expectedCommission ? (
                        <span>Exp: {formatCurrency(Number(deal.expectedCommission))}</span>
                      ) : (
                        "-"
                      )}
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46]">
                      {deal.assignedTo?.name || "Unassigned"}
                    </td>

                    <td className="py-3 px-4 text-right text-[11px] text-[#63655D]">
                      {formatDate(deal.updatedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
