import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowLeft } from "lucide-react";
import { LeadActionsModal } from "./LeadActionsModal";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      contact: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      propertyInterests: {
        include: {
          property: {
            select: {
              id: true,
              name: true,
              type: true,
              askingPrice: true,
              locality: true,
              city: true,
              status: true,
            },
          },
        },
      },
      stageHistory: {
        orderBy: { createdAt: "desc" },
      },
      callLogs: {
        include: { staff: { select: { name: true } } },
        orderBy: { callTime: "desc" },
      },
      siteVisits: {
        include: {
          property: { select: { id: true, name: true, locality: true } },
          staff: { select: { name: true } },
        },
        orderBy: { scheduledDate: "desc" },
      },
      followUps: {
        include: { assignedTo: { select: { name: true } } },
        orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      },
      deals: {
        include: {
          property: { select: { id: true, name: true, status: true } },
          assignedTo: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      activities: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!lead) notFound();

  const isOwner = user.role === "OWNER";

  const [availableProperties, staff] = await Promise.all([
    prisma.property.findMany({
      where: { status: { in: ["AVAILABLE", "ON_HOLD", "BOOKED"] } },
      select: {
        id: true,
        name: true,
        type: true,
        askingPrice: true,
        locality: true,
        city: true,
        status: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedLead = {
    ...lead,
    budgetMin: lead.budgetMin ? Number(lead.budgetMin) : null,
    budgetMax: lead.budgetMax ? Number(lead.budgetMax) : null,
    propertyInterests: lead.propertyInterests.map((pi) => ({
      ...pi,
      property: {
        ...pi.property,
        askingPrice: pi.property.askingPrice ? Number(pi.property.askingPrice) : null,
      },
    })),
    deals: lead.deals.map((d) => ({
      ...d,
      askingPrice: Number(d.askingPrice),
      agreedPrice: d.agreedPrice ? Number(d.agreedPrice) : null,
      tokenAmount: d.tokenAmount ? Number(d.tokenAmount) : null,
      expectedCommission: d.expectedCommission ? Number(d.expectedCommission) : null,
      commissionReceived: d.commissionReceived ? Number(d.commissionReceived) : null,
    })),
  };

  const serializedProperties = availableProperties.map((p) => ({
    ...p,
    askingPrice: p.askingPrice ? Number(p.askingPrice) : null,
  }));

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-5 border-b border-[#E7E5DE]">
        <div className="flex items-start space-x-3">
          <Link
            href="/leads"
            className="p-1.5 mt-0.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium text-[#111210] tracking-tight">
                {lead.contact.name}
              </h1>
              <StatusBadge status={lead.stage} />
              <span className="text-[10px] text-[#4B4D46] bg-[#F2F0EB] px-2 py-0.5 rounded border border-[#E7E5DE]">
                {lead.source.replace("_", " ")}
              </span>
            </div>
            <p className="text-xs text-[#4B4D46] mt-0.5 flex items-center gap-3">
              <span>{lead.contact.phone}</span>
              {lead.contact.email && (
                <>
                  <span>&bull;</span>
                  <span>{lead.contact.email}</span>
                </>
              )}
              <span>&bull;</span>
              <span>Assigned: {lead.assignedTo?.name || "Unassigned"}</span>
            </p>
          </div>
        </div>

        {/* Quick Action Modals Trigger */}
        <LeadActionsModal
          lead={serializedLead}
          availableProperties={serializedProperties}
          staff={staff}
          currentUserId={user.id}
          isOwner={isOwner}
        />
      </div>

      {/* Main Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Requirements, Site Visits, Follow-ups, Deals */}
        <div className="lg:col-span-8 space-y-6">
          {/* Buyer Qualification & Preferences Card */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
              Qualification & Requirements
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <span className="text-[#63655D] block mb-0.5">Budget Maximum</span>
                <span className="text-[#111210] font-medium tabular-nums text-sm">
                  {lead.budgetMax ? formatCurrency(Number(lead.budgetMax)) : "Not specified"}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Preferred Configuration</span>
                <span className="text-[#111210] font-medium">
                  {lead.preferredConfig || "-"}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Preferred Location</span>
                <span className="text-[#111210] font-medium">
                  {lead.preferredLocation || "-"}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Buying Timeline</span>
                <span className="text-[#111210]">
                  {lead.buyingTimeline?.replace(/_/g, " ") || "Exploring"}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Purpose of Purchase</span>
                <span className="text-[#111210]">
                  {lead.purposeOfPurchase?.replace(/_/g, " ") || "Self Use"}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Last Contacted</span>
                <span className="text-[#4B4D46]">
                  {lead.lastContactDate ? formatDate(lead.lastContactDate) : "Never"}
                </span>
              </div>
            </div>

            {lead.lostReason && (
              <div className="p-3 bg-[#FBF1F0] border border-[#EFC5C2] rounded text-xs text-[#A5423B]">
                <span className="font-semibold">Closed Lost Reason: </span>
                {lead.lostReason}
              </div>
            )}

            {lead.nextAction && (
              <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded flex items-center justify-between">
                <span className="text-[#4B4D46]">Next Scheduled Action:</span>
                <span className="font-medium text-[#111210]">{lead.nextAction}</span>
              </div>
            )}
          </div>

          {/* Linked Property Units */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE] flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Interested Units & Properties ({lead.propertyInterests.length})
              </h3>
            </div>

            {lead.propertyInterests.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No specific property units linked to this lead yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {lead.propertyInterests.map((interest) => (
                  <div
                    key={interest.property.id}
                    className="px-5 py-3 flex items-center justify-between hover:bg-[#FAF9F5] text-xs"
                  >
                    <div>
                      <Link
                        href={`/properties/${interest.property.id}`}
                        className="font-medium text-[#111210] hover:text-[#405B48]"
                      >
                        {interest.property.name}
                      </Link>
                      <span className="text-[#4B4D46] ml-2">
                        {interest.property.locality}, {interest.property.city}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums font-medium text-[#111210]">
                        {interest.property.askingPrice
                          ? formatCurrency(Number(interest.property.askingPrice))
                          : "-"}
                      </span>
                      <StatusBadge status={interest.property.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Site Visits Section */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE] flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Scheduled & Completed Site Visits ({lead.siteVisits.length})
              </h3>
            </div>

            {lead.siteVisits.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No site visits scheduled for this buyer yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {lead.siteVisits.map((visit) => (
                  <div key={visit.id} className="p-4 space-y-2 text-xs hover:bg-[#FAF9F5]">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-[#111210]">
                        {visit.property.name} &bull; {formatDate(visit.scheduledDate)}
                      </div>
                      <StatusBadge status={visit.status} />
                    </div>
                    <div className="text-[11px] text-[#4B4D46]">
                      Staff Assigned: {visit.staff.name}
                    </div>
                    {visit.buyerFeedback && (
                      <div className="p-2 bg-[#FAF9F5] border border-[#E7E5DE] rounded text-[11px]">
                        <span className="font-medium text-[#111210]">Feedback: </span>
                        {visit.buyerFeedback}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Follow-up Tasks */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE] flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Follow-ups & Next Actions ({lead.followUps.length})
              </h3>
            </div>

            {lead.followUps.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No pending or completed follow-ups for this lead.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {lead.followUps.map((task) => (
                  <div
                    key={task.id}
                    className="px-5 py-3 flex items-center justify-between hover:bg-[#FAF9F5] text-xs"
                  >
                    <div>
                      <div className="font-medium text-[#111210]">{task.description}</div>
                      <div className="text-[11px] text-[#4B4D46]">
                        Due: {formatDate(task.dueDate)} &bull; {task.actionType} &bull; Assigned: {task.assignedTo.name}
                      </div>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Deals & Bookings for this Lead */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE] flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Transactions & Bookings ({lead.deals.length})
              </h3>
            </div>

            {lead.deals.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No deals or booking agreements initiated for this buyer.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {lead.deals.map((deal) => (
                  <Link
                    key={deal.id}
                    href={`/deals/${deal.id}`}
                    className="px-5 py-3 flex items-center justify-between hover:bg-[#FAF9F5] text-xs"
                  >
                    <div>
                      <span className="font-medium text-[#111210]">{deal.property.name}</span>
                      <span className="text-[#4B4D46] ml-2">({deal.dealType.replace("_", " ")})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums font-medium text-[#111210]">
                        {deal.agreedPrice
                          ? formatCurrency(Number(deal.agreedPrice))
                          : formatCurrency(Number(deal.askingPrice))}
                      </span>
                      <StatusBadge status={deal.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): Chronological Activity Timeline & Call Logs */}
        <div className="lg:col-span-4 space-y-6">
          {/* Call Logs */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Call History ({lead.callLogs.length})
            </h3>

            {lead.callLogs.length === 0 ? (
              <div className="py-4 text-center text-xs text-[#4B4D46]">
                No calls recorded yet. Use &ldquo;Log Call&rdquo; above.
              </div>
            ) : (
              <div className="space-y-3">
                {lead.callLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded bg-[#FAF9F5] border border-[#E7E5DE] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[#111210]">
                        {log.outcome.replace("_", " ")}
                      </span>
                      <span className="text-[10px] text-[#63655D]">
                        {formatDate(log.callTime)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#4B4D46]">
                      Staff: {log.staff.name}
                      {log.interestLevel && <span> &bull; Interest: {log.interestLevel}</span>}
                    </div>
                    {log.notes && (
                      <p className="text-[11px] text-[#111210] pt-1 border-t border-[#E7E5DE]">
                        &ldquo;{log.notes}&rdquo;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Chronological Activity Timeline
            </h3>

            {lead.activities.length === 0 ? (
              <div className="py-4 text-center text-xs text-[#4B4D46]">
                No actions recorded in timeline.
              </div>
            ) : (
              <div className="relative pl-4 space-y-4 before:absolute before:left-1 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E7E5DE]">
                {lead.activities.map((act) => (
                  <div key={act.id} className="relative text-xs space-y-0.5">
                    <div className="absolute -left-[19px] top-1.5 w-2 h-2 rounded-full bg-[#405B48]" />
                    <div className="text-[11px] font-medium text-[#111210]">
                      {act.description}
                    </div>
                    <div className="text-[10px] text-[#63655D]">
                      {formatDate(act.createdAt)} &bull; {act.user?.name || "System"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
