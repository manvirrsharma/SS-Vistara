import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getResourceScope, isAdministrativeRole } from "@/lib/permissions";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowLeft } from "lucide-react";
import { DealUpdateModal } from "./DealUpdateModal";
import { DocumentUploader } from "@/components/DocumentUploader";

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      property: true,
      buyer: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      documents: {
        include: { uploadedBy: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
      tasks: {
        include: { assignedTo: { select: { name: true } } },
        orderBy: { dueDate: "asc" },
      },
    },
  });

  if (!deal) notFound();

  const scope = getResourceScope(user.role, "deals", "view");
  if (scope === "ASSIGNED_ONLY" && deal.assignedToId !== user.id) {
    notFound();
  }

  const isOwner = isAdministrativeRole(user.role);

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-5 border-b border-[#E7E5DE]">
        <div className="flex items-start space-x-3">
          <Link
            href="/deals"
            className="p-1.5 mt-0.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium text-[#111210] tracking-tight">
                {deal.property.name} &bull; {deal.buyer.name}
              </h1>
              <StatusBadge status={deal.status} />
            </div>
            <p className="text-xs text-[#4B4D46] mt-0.5">
              Type: {deal.dealType.replace("_", " ")} &bull; Created {formatDate(deal.createdAt)} &bull; Assigned: {deal.assignedTo?.name || "Unassigned"}
            </p>
          </div>
        </div>

        <DealUpdateModal
          deal={{
            id: deal.id,
            status: deal.status,
            agreedPrice: deal.agreedPrice ? Number(deal.agreedPrice) : null,
            tokenAmount: deal.tokenAmount ? Number(deal.tokenAmount) : null,
            expectedCommission: deal.expectedCommission ? Number(deal.expectedCommission) : null,
            commissionReceived: deal.commissionReceived ? Number(deal.commissionReceived) : null,
            notes: deal.notes,
          }}
          isOwner={isOwner}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Financials & Tasks (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
              Deal Financials & Settlement Status
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Asking Price</span>
                <span className="text-[#111210] font-medium tabular-nums text-sm">
                  {formatCurrency(Number(deal.askingPrice))}
                </span>
              </div>

              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Agreed / Closed Price</span>
                <span className="text-[#111210] font-medium tabular-nums text-sm">
                  {deal.agreedPrice ? formatCurrency(Number(deal.agreedPrice)) : "In negotiation"}
                </span>
              </div>

              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Token Booking Amount</span>
                <span className="text-[#111210] font-medium tabular-nums text-sm">
                  {deal.tokenAmount ? formatCurrency(Number(deal.tokenAmount)) : "No token yet"}
                </span>
              </div>

              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Expected Commission</span>
                <span className="text-[#986C2D] font-medium tabular-nums text-sm">
                  {deal.expectedCommission
                    ? formatCurrency(Number(deal.expectedCommission))
                    : "-"}
                </span>
              </div>

              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Commission Actually Received</span>
                <span className="text-[#405B48] font-medium tabular-nums text-sm">
                  {deal.commissionReceived
                    ? formatCurrency(Number(deal.commissionReceived))
                    : "₹0.00"}
                </span>
              </div>

              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Target Closing Date</span>
                <span className="text-[#111210] font-medium text-sm">
                  {formatDate(deal.expectedClosingDate)}
                </span>
              </div>
            </div>

            {deal.notes && (
              <div className="pt-3 border-t border-[#E7E5DE]">
                <span className="text-[11px] font-medium text-[#4B4D46] block mb-1">
                  Deal Notes & Milestones
                </span>
                <p className="text-xs text-[#111210] leading-relaxed bg-[#FAF9F5] p-3 rounded border border-[#E7E5DE]">
                  {deal.notes}
                </p>
              </div>
            )}
          </div>

          {/* Deal Tasks */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Follow-ups & Milestone Tasks ({deal.tasks.length})
              </h3>
            </div>

            {deal.tasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No action items scheduled for this deal.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {deal.tasks.map((task) => (
                  <div key={task.id} className="p-3 text-xs flex items-center justify-between">
                    <div>
                      <div className="font-medium text-[#111210]">{task.title}</div>
                      <div className="text-[11px] text-[#4B4D46]">
                        Due: {formatDate(task.dueDate)} &bull; {task.assignedTo?.name || "Staff"}
                      </div>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Connected Parties & Documents (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-3 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
              Parties
            </h3>

            <div className="p-3 rounded bg-[#FAF9F5] border border-[#E7E5DE] space-y-0.5">
              <span className="text-[10px] uppercase font-medium text-[#63655D]">Property</span>
              <Link
                href={`/properties/${deal.property.id}`}
                className="font-medium text-[#111210] hover:text-[#405B48] block"
              >
                {deal.property.name}
              </Link>
              <div className="text-[11px] text-[#4B4D46]">
                {deal.property.locality}, {deal.property.city}
              </div>
            </div>

            <div className="p-3 rounded bg-[#FAF9F5] border border-[#E7E5DE] space-y-0.5">
              <span className="text-[10px] uppercase font-medium text-[#63655D]">Buyer Contact</span>
              <Link
                href={`/contacts/${deal.buyer.id}`}
                className="font-medium text-[#111210] hover:text-[#405B48] block"
              >
                {deal.buyer.name}
              </Link>
              <div className="text-[11px] text-[#4B4D46]">{deal.buyer.phone}</div>
            </div>
          </div>

          {/* Deal Documents */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Documents & Receipts
            </h3>

            <DocumentUploader dealId={deal.id} />

            <div className="pt-2 border-t border-[#E7E5DE] space-y-2">
              {deal.documents.length === 0 ? (
                <div className="py-4 text-center text-xs text-[#4B4D46]">
                  No receipts or agreements uploaded.
                </div>
              ) : (
                deal.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-2.5 rounded bg-[#FAF9F5] border border-[#E7E5DE] flex items-center justify-between text-xs"
                  >
                    <div className="overflow-hidden pr-2">
                      <div className="font-medium text-[#111210] truncate">{doc.title}</div>
                      <div className="text-[10px] text-[#63655D]">{formatDate(doc.createdAt)}</div>
                    </div>
                    <a
                      href={`/api/documents/${doc.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1 rounded border border-[#E7E5DE] bg-white text-[#405B48] text-[11px] font-medium"
                    >
                      Download
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
