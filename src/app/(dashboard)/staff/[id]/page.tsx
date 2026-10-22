import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowLeft } from "lucide-react";

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  if (currentUser.role !== "OWNER") {
    redirect("/dashboard");
  }

  const { id } = await params;
  const staff = await prisma.user.findUnique({
    where: { id },
    include: {
      assignedLeads: {
        include: { contact: true },
        orderBy: { createdAt: "desc" },
      },
      assignedDeals: {
        include: { property: true, buyer: true },
        orderBy: { createdAt: "desc" },
      },
      assignedTasks: {
        orderBy: { dueDate: "asc" },
      },
      activityLogs: {
        take: 20,
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!staff) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-start space-x-3 pb-5 border-b border-[#E7E5DE]">
        <Link
          href="/staff"
          className="p-1.5 mt-0.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-[#111210] tracking-tight">
              {staff.name}
            </h1>
            <StatusBadge status={staff.status} />
          </div>
          <p className="text-xs text-[#4B4D46] mt-0.5">
            {staff.jobTitle || "Agency Staff"} &bull; {staff.email} &bull; {staff.phone || "No phone"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Assigned Leads, Deals & Tasks (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Assigned Leads */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Assigned Inquiries & Leads ({staff.assignedLeads.length})
              </h3>
            </div>
            {staff.assignedLeads.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">No leads assigned.</div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {staff.assignedLeads.map((lead) => (
                  <Link
                    key={lead.id}
                    href={`/leads/${lead.id}`}
                    className="p-3 text-xs flex items-center justify-between hover:bg-[#FAF9F5] transition-colors"
                  >
                    <div>
                      <div className="font-medium text-[#111210]">{lead.contact.name}</div>
                      <div className="text-[11px] text-[#4B4D46]">{lead.notes || "No notes"}</div>
                    </div>
                    <StatusBadge status={lead.stage} />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Deals */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Assigned Deals ({staff.assignedDeals.length})
              </h3>
            </div>
            {staff.assignedDeals.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">No deals assigned.</div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {staff.assignedDeals.map((deal) => (
                  <div key={deal.id} className="p-3 text-xs flex items-center justify-between">
                    <div>
                      <div className="font-medium text-[#111210]">{deal.property.name}</div>
                      <div className="text-[11px] text-[#4B4D46]">Buyer: {deal.buyer.name}</div>
                    </div>
                    <StatusBadge status={deal.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Tasks */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Pending & Scheduled Action Items ({staff.assignedTasks.length})
              </h3>
            </div>
            {staff.assignedTasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">No tasks pending.</div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {staff.assignedTasks.map((task) => (
                  <div key={task.id} className="p-3 text-xs flex items-center justify-between">
                    <div>
                      <div className="font-medium text-[#111210]">{task.title}</div>
                      <div className="text-[11px] text-[#4B4D46]">Due: {formatDate(task.dueDate)}</div>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Activity Stream (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-[#E7E5DE] rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E7E5DE]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Recorded Activities
            </h3>
          </div>
          {staff.activityLogs.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#4B4D46]">No activity logged yet.</div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {staff.activityLogs.map((log) => (
                <div key={log.id} className="p-3 text-xs space-y-1">
                  <div className="text-[#111210]">{log.description}</div>
                  <div className="text-[10px] text-[#63655D] flex items-center justify-between">
                    <span>{log.action}</span>
                    <span>{formatDate(log.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
