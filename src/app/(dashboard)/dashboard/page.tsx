import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Plus,
  ArrowRight,
  Clock,
  Calendar,
  AlertCircle,
  Building2,
  Users,
  Phone,
  Eye,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isOwner = user.role === "OWNER";
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  // 1. Metric: Active available property units
  const availablePropertiesCount = await prisma.property.count({
    where: { status: "AVAILABLE" },
  });

  // 2. Metric: Open leads in funnel
  const openLeadsCount = await prisma.lead.count({
    where: {
      stage: {
        in: [
          "NEW_LEAD",
          "QUALIFICATION",
          "CONTACTED",
          "SITE_VISIT_SCHEDULED",
          "SITE_VISIT_COMPLETED",
          "FOLLOW_UP_NEGOTIATION",
        ],
      },
      ...(isOwner ? {} : { assignedToId: user.id }),
    },
  });

  // 3. Metric: Active deals & bookings
  const activeDealsCount = await prisma.deal.count({
    where: {
      status: { in: ["NEGOTIATION", "BOOKED"] },
      ...(isOwner ? {} : { assignedToId: user.id }),
    },
  });

  // 4. Metric: Outstanding rent
  const currentMonthPayments = await prisma.rentPayment.findMany({
    where: { periodMonth: currentMonth, periodYear: currentYear },
    include: { collections: true },
  });

  let totalDue = 0;
  let totalCollected = 0;
  currentMonthPayments.forEach((p) => {
    totalDue += Number(p.amountDue);
    const collected = p.collections.reduce((sum, c) => sum + Number(c.amountPaid), 0);
    totalCollected += collected;
  });
  const outstandingRent = Math.max(0, totalDue - totalCollected);

  // Follow-ups due today or overdue
  const pendingFollowUps = await prisma.followUp.findMany({
    where: {
      status: "PENDING",
      dueDate: { lte: endOfToday },
      ...(isOwner ? {} : { assignedToId: user.id }),
    },
    take: 6,
    orderBy: { dueDate: "asc" },
    include: {
      assignedTo: { select: { name: true } },
      lead: {
        include: {
          contact: { select: { id: true, name: true, phone: true } },
          propertyInterests: {
            include: { property: { select: { name: true } } },
            take: 1,
          },
        },
      },
    },
  });

  // Upcoming Site Visits
  const upcomingSiteVisits = await prisma.siteVisit.findMany({
    where: {
      status: "SCHEDULED",
      scheduledDate: { gte: startOfToday },
      ...(isOwner ? {} : { staffId: user.id }),
    },
    take: 5,
    orderBy: { scheduledDate: "asc" },
    include: {
      property: { select: { id: true, name: true, locality: true } },
      lead: {
        include: {
          contact: { select: { name: true, phone: true } },
        },
      },
      staff: { select: { name: true } },
    },
  });

  // Active Deals
  const activeDeals = await prisma.deal.findMany({
    where: {
      status: { in: ["NEGOTIATION", "BOOKED"] },
      ...(isOwner ? {} : { assignedToId: user.id }),
    },
    take: 5,
    orderBy: { updatedAt: "desc" },
    include: {
      property: { select: { name: true } },
      buyer: { select: { name: true, phone: true } },
      assignedTo: { select: { name: true } },
    },
  });

  // Recent operational activity logs
  const recentActivities = await prisma.activity.findMany({
    take: 6,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true } },
      lead: { include: { contact: { select: { name: true } } } },
    },
  });

  return (
    <div className="space-y-7">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-3 pb-4 border-b border-[#E7E5DE]">
        <div>
          <h1 className="text-xl sm:text-2xl font-normal text-[#111210] tracking-tight">
            Daily Operations Overview
          </h1>
          <p className="text-xs text-[#4B4D46] mt-0.5">
            {formatDate(now)} &bull; {user.name} ({isOwner ? "Agency Owner" : "Staff Member"})
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Link
            href="/leads/new"
            className="flex-1 sm:flex-initial justify-center inline-flex items-center px-3 py-2 sm:py-1.5 text-xs font-medium text-[#111210] bg-white hover:bg-[#FAF9F5] border border-[#E7E5DE] rounded transition-colors active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 mr-1 text-[#4B4D46]" />
            Capture Lead
          </Link>
          <Link
            href="/properties/new"
            className="flex-1 sm:flex-initial justify-center inline-flex items-center px-3 py-2 sm:py-1.5 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded transition-colors active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add Property
          </Link>
        </div>
      </div>

      {/* Understated Section: 4 Core Operational Metrics */}
      <div className="bg-white border border-[#E7E5DE] rounded divide-y sm:divide-y-0 sm:divide-x divide-[#E7E5DE] grid grid-cols-2 lg:grid-cols-4">
        {/* Metric 1 */}
        <div className="p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-[12px] text-[#4B4D46] font-normal">Available Units</div>
          <div className="text-xl sm:text-2xl font-normal text-[#111210] mt-0.5 sm:mt-1 tabular-nums">
            {availablePropertiesCount}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#63655D] mt-0.5">Ready for booking</div>
        </div>

        {/* Metric 2 */}
        <div className="p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-[12px] text-[#4B4D46] font-normal">Active Leads</div>
          <div className="text-xl sm:text-2xl font-normal text-[#111210] mt-0.5 sm:mt-1 tabular-nums">
            {openLeadsCount}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#63655D] mt-0.5">In sales pipeline</div>
        </div>

        {/* Metric 3 */}
        <div className="p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-[12px] text-[#4B4D46] font-normal">Active Deals</div>
          <div className="text-xl sm:text-2xl font-normal text-[#111210] mt-0.5 sm:mt-1 tabular-nums">
            {activeDealsCount}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#63655D] mt-0.5">Bookings & negotiations</div>
        </div>

        {/* Metric 4 */}
        <div className="p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-[12px] text-[#4B4D46] font-normal">Outstanding Rent</div>
          <div className="text-xl sm:text-2xl font-normal text-[#111210] mt-0.5 sm:mt-1 tabular-nums truncate">
            {formatCurrency(outstandingRent)}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#63655D] mt-0.5">Due for current month</div>
        </div>
      </div>

      {/* Main Dual Operational Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Follow-ups Due (7 Cols) */}
        <div className="lg:col-span-7 bg-white border border-[#E7E5DE] rounded">
          <div className="px-5 py-3.5 border-b border-[#E7E5DE] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#111210]">
              Follow-ups Due & Reminders
            </h2>
            <Link
              href="/tasks"
              className="text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
            >
              All tasks &rarr;
            </Link>
          </div>

          {pendingFollowUps.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4B4D46]">
              No follow-ups overdue or due today. All staff up to date.
            </div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {pendingFollowUps.map((task) => (
                <div
                  key={task.id}
                  className="px-4 sm:px-5 py-3 hover:bg-[#FAF9F5] transition-colors flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-[13px] font-medium text-[#111210] truncate">
                      {task.description}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-[#4B4D46]">
                      <span className="text-[#986C2D] font-medium whitespace-nowrap">{formatDate(task.dueDate)}</span>
                      <span>&bull;</span>
                      <span className="truncate">Assigned: {task.assignedTo?.name}</span>
                      {task.lead && (
                        <>
                          <span>&bull;</span>
                          <Link
                            href={`/leads/${task.lead.id}`}
                            className="text-[#111210] font-medium hover:text-[#405B48] truncate"
                          >
                            {task.lead.contact.name}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 bg-[#FAF9F5] border border-[#E7E5DE] rounded text-[#4B4D46] whitespace-nowrap flex-shrink-0">
                    {task.actionType}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Site Visits (5 Cols) */}
        <div className="lg:col-span-5 bg-white border border-[#E7E5DE] rounded">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E7E5DE] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#111210]">
              Upcoming Site Visits
            </h2>
            <Link
              href="/leads"
              className="text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
            >
              Pipeline &rarr;
            </Link>
          </div>

          {upcomingSiteVisits.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4B4D46]">
              No upcoming site visits scheduled for this period.
            </div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {upcomingSiteVisits.map((visit) => (
                <div key={visit.id} className="px-4 sm:px-5 py-3 hover:bg-[#FAF9F5] text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#111210] truncate">
                      {visit.property.name}
                    </span>
                    <span className="text-[11px] text-[#405B48] font-medium whitespace-nowrap flex-shrink-0">
                      {formatDate(visit.scheduledDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#4B4D46] text-[11px]">
                    <span className="truncate pr-1">Buyer: {visit.lead.contact.name}</span>
                    <span className="truncate pl-1 flex-shrink-0">Staff: {visit.staff.name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Operational Pipeline & Recent Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Deals Progress */}
        <div className="lg:col-span-6 bg-white border border-[#E7E5DE] rounded">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E7E5DE] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#111210]">
              Deals in Progress
            </h2>
            <Link
              href="/deals"
              className="text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
            >
              All deals &rarr;
            </Link>
          </div>

          {activeDeals.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4B4D46]">
              No active deals currently in pipeline.
            </div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {activeDeals.map((deal) => (
                <Link
                  key={deal.id}
                  href={`/deals/${deal.id}`}
                  className="block px-4 sm:px-5 py-3 hover:bg-[#FAF9F5] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-[#111210] truncate">
                      {deal.property.name}
                    </span>
                    <StatusBadge status={deal.status} className="flex-shrink-0" />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#4B4D46] mt-1 gap-2">
                    <span className="truncate">Buyer: {deal.buyer.name}</span>
                    <span className="tabular-nums font-medium text-[#111210] whitespace-nowrap flex-shrink-0">
                      {deal.agreedPrice
                        ? formatCurrency(Number(deal.agreedPrice))
                        : "In negotiation"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Real Activity Stream */}
        <div className="lg:col-span-6 bg-white border border-[#E7E5DE] rounded">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E7E5DE]">
            <h2 className="text-sm font-medium text-[#111210]">
              Recent Activity Stream
            </h2>
          </div>

          <div className="divide-y divide-[#E7E5DE]">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="px-4 sm:px-5 py-2.5 text-xs flex items-center justify-between hover:bg-[#FAF9F5] transition-colors gap-2"
              >
                <div className="flex items-center space-x-1.5 sm:space-x-2 text-[#111210] truncate min-w-0 pr-1">
                  <span className="font-medium text-[#405B48] flex-shrink-0">
                    {act.user?.name || "System"}
                  </span>
                  <span className="text-[#4B4D46] flex-shrink-0">&mdash;</span>
                  <span className="truncate">{act.description}</span>
                </div>
                <span className="text-[10px] sm:text-[11px] text-[#63655D] whitespace-nowrap ml-1 flex-shrink-0">
                  {formatDate(act.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
