import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowLeft } from "lucide-react";
import { ContactActionModals } from "./ContactActionModals";

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true } },
      leads: {
        include: {
          assignedTo: { select: { name: true } },
          followUps: { where: { status: "PENDING" }, orderBy: { dueDate: "asc" }, take: 1 },
        },
        orderBy: { createdAt: "desc" },
      },
      dealsAsBuyer: {
        include: {
          property: true,
          assignedTo: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      ownedProperties: true,
      tasks: {
        include: { assignedTo: { select: { name: true } } },
        orderBy: { dueDate: "asc" },
      },
    },
  });

  if (!contact) notFound();

  const rawAvailableProperties = await prisma.property.findMany({
    where: { status: { in: ["AVAILABLE", "ON_HOLD"] } },
    select: { id: true, name: true, askingPrice: true, type: true },
  });

  const availableProperties = rawAvailableProperties.map((p) => ({
    ...p,
    askingPrice: p.askingPrice ? Number(p.askingPrice) : null,
  }));

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-5 border-b border-[#E7E5DE]">
        <div className="flex items-start space-x-3">
          <Link
            href="/contacts"
            className="p-1.5 mt-0.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium text-[#111210] tracking-tight">
                {contact.name}
              </h1>
              <StatusBadge status={contact.type} />
            </div>
            <p className="text-xs text-[#4B4D46] mt-0.5 flex items-center gap-3">
              <span>{contact.phone}</span>
              {contact.email && (
                <>
                  <span>&bull;</span>
                  <span>{contact.email}</span>
                </>
              )}
              {contact.address && (
                <>
                  <span>&bull;</span>
                  <span>{contact.address}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <ContactActionModals
          contact={{
            id: contact.id,
            name: contact.name,
            type: contact.type,
            assignedToId: contact.assignedToId,
          }}
          availableProperties={availableProperties}
          currentUserId={user.id}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Inquiries & Deals (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Customer Inquiries History */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Lead Inquiries & Follow-up History ({contact.leads.length})
              </h3>
            </div>

            {contact.leads.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No inquiries recorded for this contact yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {contact.leads.map((lead) => (
                  <Link
                    key={lead.id}
                    href={`/leads/${lead.id}`}
                    className="block p-4 space-y-1.5 text-xs hover:bg-[#FAF9F5] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[#4B4D46]">Source: {lead.source.replace(/_/g, " ")}</span>
                      <StatusBadge status={lead.stage} />
                    </div>
                    <p className="text-[#111210] font-medium">{lead.notes || "No notes entered"}</p>
                    <div className="flex items-center justify-between text-[11px] text-[#63655D] pt-1 border-t border-[#F2F0EB]">
                      <span>Assigned: {lead.assignedTo?.name || "Unassigned"}</span>
                      <span>
                        {lead.followUps[0]
                          ? `Next Action: ${formatDate(lead.followUps[0].dueDate)}`
                          : "No follow-up set"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Deals as Buyer */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Transactions & Deals ({contact.dealsAsBuyer.length})
              </h3>
            </div>

            {contact.dealsAsBuyer.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No active or past purchase transactions as buyer.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {contact.dealsAsBuyer.map((deal) => (
                  <Link
                    key={deal.id}
                    href={`/deals/${deal.id}`}
                    className="p-4 flex items-center justify-between hover:bg-[#FAF9F5] text-xs transition"
                  >
                    <div>
                      <div className="font-medium text-[#111210]">{deal.property.name}</div>
                      <div className="text-[11px] text-[#4B4D46] mt-0.5">
                        Agreed Price:{" "}
                        {deal.agreedPrice
                          ? formatCurrency(Number(deal.agreedPrice))
                          : formatCurrency(Number(deal.askingPrice))}
                      </div>
                    </div>
                    <StatusBadge status={deal.status} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Profile Info & Linked Tasks (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-3 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
              Contact Details
            </h3>

            <div className="space-y-2">
              <div>
                <span className="text-[#63655D] block mb-0.5">Assigned Staff</span>
                <span className="text-[#111210] font-medium">
                  {contact.assignedTo?.name || "Unassigned"}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Address</span>
                <span className="text-[#111210]">{contact.address || "-"}</span>
              </div>

              {contact.notes && (
                <div>
                  <span className="text-[#63655D] block mb-0.5">Customer Notes</span>
                  <p className="text-[#111210] bg-[#FAF9F5] p-2.5 rounded border border-[#E7E5DE]">
                    {contact.notes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Assigned Tasks */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Linked Follow-ups ({contact.tasks.length})
              </h3>
            </div>

            {contact.tasks.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#4B4D46]">
                No pending tasks linked to this contact.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {contact.tasks.map((task) => (
                  <div key={task.id} className="p-3 text-xs space-y-1">
                    <div className="font-medium text-[#111210]">{task.title}</div>
                    <div className="flex items-center justify-between text-[11px] text-[#4B4D46]">
                      <span>Due: {formatDate(task.dueDate)}</span>
                      <StatusBadge status={task.status} />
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
