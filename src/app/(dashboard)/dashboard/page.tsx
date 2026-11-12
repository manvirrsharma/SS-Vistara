import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MASTER_STAGES } from "@/lib/funnel/transitions";
import { DashboardOverviewClient } from "./DashboardOverviewClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isOwner = user.role === "OWNER" || user.role === "ADMIN" || user.role === "SUPER_ADMIN";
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
  const whereLead = isOwner ? {} : { assignedToId: user.id };
  const openLeadsCount = await prisma.lead.count({
    where: {
      ...whereLead,
      stage: {
        notIn: ["POSSESSION_CLOSED", "CLOSED_LOST", "LOST_CLOSED"],
      },
    },
  });

  // 2b. Funnel Counts for all 12 Steps
  const leadsByStageRaw = await prisma.lead.groupBy({
    by: ["stage"],
    where: whereLead,
    _count: { id: true },
  });

  const stageCountsMap = new Map<string, number>();
  leadsByStageRaw.forEach((item) => {
    stageCountsMap.set(item.stage, item._count.id);
  });

  const funnelStepsData = MASTER_STAGES.map((s) => ({
    id: s.id,
    label: s.label,
    order: s.order,
    category: s.category,
    count: stageCountsMap.get(s.id) || 0,
  }));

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
  const pendingFollowUpsRaw = await prisma.followUp.findMany({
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
        select: {
          id: true,
          contact: { select: { id: true, name: true, phone: true } },
        },
      },
    },
  });

  // Upcoming Site Visits
  const upcomingSiteVisitsRaw = await prisma.siteVisit.findMany({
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
  const activeDealsRaw = await prisma.deal.findMany({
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
  const recentActivitiesRaw = await prisma.activity.findMany({
    take: 6,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true } },
      lead: { include: { contact: { select: { name: true } } } },
    },
  });

  // Feature Overview Figures / Counts
  const [
    staffCount,
    propertiesCount,
    totalLeadsCount,
    callLogsCount,
    siteVisitsCount,
    contactsCount,
    totalDealsCount,
    tasksCount,
    rentalsCount,
    expensesAggregate,
    allProjects,
    allUsers,
  ] = await Promise.all([
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.property.count(),
    prisma.lead.count(isOwner ? undefined : { where: { assignedToId: user.id } }),
    prisma.callLog.count(isOwner ? undefined : { where: { staffId: user.id } }),
    prisma.siteVisit.count(isOwner ? undefined : { where: { staffId: user.id } }),
    prisma.contact.count(),
    prisma.deal.count(isOwner ? undefined : { where: { assignedToId: user.id } }),
    prisma.task.count(isOwner ? undefined : { where: { assignedToId: user.id } }),
    prisma.rentalAgreement.count({ where: { status: "ACTIVE" } }),
    prisma.expense.aggregate({ _sum: { amount: true }, _count: { id: true } }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, role: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const featureFigures = {
    staffCount,
    propertiesCount,
    totalLeadsCount,
    callLogsCount,
    siteVisitsCount,
    contactsCount,
    totalDealsCount,
    tasksCount,
    rentalsCount,
    expensesCount: expensesAggregate._count.id || 0,
    expensesTotal: Number(expensesAggregate._sum.amount || 0),
  };

  return (
    <DashboardOverviewClient
      user={{
        id: user.id,
        name: user.name,
        role: user.role,
        email: user.email,
      }}
      isOwner={isOwner}
      availablePropertiesCount={availablePropertiesCount}
      openLeadsCount={openLeadsCount}
      activeDealsCount={activeDealsCount}
      outstandingRent={outstandingRent}
      funnelSteps={funnelStepsData}
      featureFigures={featureFigures}
      projects={allProjects}
      usersList={allUsers}
      pendingFollowUps={pendingFollowUpsRaw.map((f) => ({
        id: f.id,
        description: f.description,
        dueDate: f.dueDate.toISOString(),
        actionType: f.actionType,
        assignedTo: f.assignedTo,
        lead: f.lead,
      }))}
      upcomingSiteVisits={upcomingSiteVisitsRaw.map((v) => ({
        id: v.id,
        scheduledDate: v.scheduledDate.toISOString(),
        property: v.property,
        lead: v.lead,
        staff: v.staff,
      }))}
      activeDeals={activeDealsRaw.map((d) => ({
        id: d.id,
        status: d.status,
        agreedPrice: d.agreedPrice ? Number(d.agreedPrice) : null,
        property: d.property,
        buyer: d.buyer,
      }))}
      recentActivities={recentActivitiesRaw.map((a) => ({
        id: a.id,
        createdAt: a.createdAt.toISOString(),
        description: a.description,
        user: a.user,
      }))}
    />
  );
}
