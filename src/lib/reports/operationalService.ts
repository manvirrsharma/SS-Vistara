import { prisma } from "@/lib/prisma";
import { hasPermission, getResourceScope } from "@/lib/permissions";

export interface OperationalReportFilter {
  startDate?: string | null;
  endDate?: string | null;
  projectId?: string | null;
  staffId?: string | null;
}

export async function generateOperationalReportSafe(
  user: { id: string; role: any },
  filters: OperationalReportFilter = {}
) {
  if (!hasPermission(user.role, "operational_reports", "view")) {
    throw new Error("FORBIDDEN: Insufficient permissions to view operational reports");
  }

  const scope = getResourceScope(user.role, "operational_reports", "view");

  let dateFilter: { gte?: Date; lte?: Date } | undefined;
  if (filters.startDate || filters.endDate) {
    dateFilter = {};
    if (filters.startDate) {
      const start = new Date(filters.startDate);
      if (!isNaN(start.getTime())) {
        dateFilter.gte = start;
      }
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      if (!isNaN(end.getTime())) {
        if (filters.endDate.length === 10) {
          end.setUTCHours(23, 59, 59, 999);
        }
        dateFilter.lte = end;
      }
    }
  }

  const effectiveStaffId = scope === "ASSIGNED_ONLY" ? user.id : filters.staffId || undefined;

  // 1. Leads
  const leadWhere: any = {};
  if (dateFilter) leadWhere.createdAt = dateFilter;
  if (effectiveStaffId) leadWhere.assignedToId = effectiveStaffId;
  if (filters.projectId) {
    leadWhere.projectInterests = {
      some: { projectId: filters.projectId },
    };
  }

  const [
    leadsByStageRaw,
    leadsBySourceRaw,
    leadsByQualificationRaw,
    totalLeadsCount,
    wonLeadsCount,
  ] = await Promise.all([
    prisma.lead.groupBy({
      by: ["stage"],
      where: leadWhere,
      _count: { id: true },
    }),
    prisma.lead.groupBy({
      by: ["source"],
      where: leadWhere,
      _count: { id: true },
    }),
    prisma.lead.groupBy({
      by: ["qualificationStatus"],
      where: leadWhere,
      _count: { id: true },
    }),
    prisma.lead.count({ where: leadWhere }),
    prisma.lead.count({
      where: {
        ...leadWhere,
        stage: "BOOKING_WON",
      },
    }),
  ]);

  const leadsByStage = leadsByStageRaw.map((item) => ({
    stage: item.stage,
    count: item._count.id,
  }));

  const leadsBySource = leadsBySourceRaw.map((item) => ({
    source: item.source,
    count: item._count.id,
  }));

  const leadsByQualification = leadsByQualificationRaw.map((item) => ({
    status: item.qualificationStatus || "UNQUALIFIED",
    count: item._count.id,
  }));

  const conversionRate = totalLeadsCount > 0 ? (wonLeadsCount / totalLeadsCount) * 100 : 0;

  // 2. Follow-ups
  const followUpWhere: any = {};
  if (effectiveStaffId) followUpWhere.assignedToId = effectiveStaffId;
  if (filters.projectId) {
    followUpWhere.lead = {
      projectInterests: { some: { projectId: filters.projectId } },
    };
  }

  const now = new Date();
  const [pendingFollowUps, overdueFollowUps, completedFollowUps] = await Promise.all([
    prisma.followUp.count({
      where: {
        ...followUpWhere,
        status: "PENDING",
      },
    }),
    prisma.followUp.count({
      where: {
        ...followUpWhere,
        status: "PENDING",
        dueDate: { lt: now },
      },
    }),
    prisma.followUp.count({
      where: {
        ...followUpWhere,
        status: "COMPLETED",
      },
    }),
  ]);

  // 3. Site visits
  const siteVisitWhere: any = {};
  if (dateFilter) siteVisitWhere.scheduledDate = dateFilter;
  if (effectiveStaffId) siteVisitWhere.staffId = effectiveStaffId;
  if (filters.projectId) {
    siteVisitWhere.property = {
      projectId: filters.projectId,
    };
  }

  const siteVisitsByStatusRaw = await prisma.siteVisit.groupBy({
    by: ["status"],
    where: siteVisitWhere,
    _count: { id: true },
  });

  const siteVisits = {
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    total: 0,
  };

  siteVisitsByStatusRaw.forEach((item) => {
    siteVisits.total += item._count.id;
    if (item.status === "SCHEDULED") siteVisits.scheduled += item._count.id;
    else if (item.status === "COMPLETED") siteVisits.completed += item._count.id;
    else if (item.status === "CANCELLED") siteVisits.cancelled += item._count.id;
    else if (item.status === "NO_SHOW") siteVisits.noShow += item._count.id;
  });

  // 4. Bookings & Deals
  const dealWhere: any = {};
  if (dateFilter) dealWhere.createdAt = dateFilter;
  if (effectiveStaffId) dealWhere.assignedToId = effectiveStaffId;
  if (filters.projectId) {
    dealWhere.property = {
      projectId: filters.projectId,
    };
  }

  const [dealsByStatusRaw, dealsByProjectList] = await Promise.all([
    prisma.deal.groupBy({
      by: ["status"],
      where: dealWhere,
      _count: { id: true },
      _sum: {
        agreedPrice: true,
        tokenAmount: true,
        expectedCommission: true,
        commissionReceived: true,
      },
    }),
    prisma.deal.findMany({
      where: dealWhere,
      select: {
        id: true,
        status: true,
        dealType: true,
        agreedPrice: true,
        tokenAmount: true,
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
  ]);

  const bookingsByStatus = dealsByStatusRaw.map((item) => ({
    status: item.status,
    count: item._count.id,
    totalAgreedPrice: Number(item._sum.agreedPrice || 0),
    totalTokenAmount: Number(item._sum.tokenAmount || 0),
    commissionReceived: Number(item._sum.commissionReceived || 0),
  }));

  const dealsByProjectMap: Record<string, { projectName: string; projectCode: string; totalDeals: number; bookedCount: number; totalVolume: number }> = {};
  dealsByProjectList.forEach((d) => {
    const projId = d.property.project?.id || "unassigned_project";
    const projName = d.property.project?.name || "Independent / General Properties";
    const projCode = d.property.project?.code || "-";

    if (!dealsByProjectMap[projId]) {
      dealsByProjectMap[projId] = {
        projectName: projName,
        projectCode: projCode,
        totalDeals: 0,
        bookedCount: 0,
        totalVolume: 0,
      };
    }

    dealsByProjectMap[projId].totalDeals += 1;
    if (d.status === "BOOKED" || d.status === "CLOSED") {
      dealsByProjectMap[projId].bookedCount += 1;
      dealsByProjectMap[projId].totalVolume += Number(d.agreedPrice || 0);
    }
  });

  const dealsByProject = Object.values(dealsByProjectMap);

  // 5. Expenses
  const expenseWhere: any = {};
  if (dateFilter) expenseWhere.date = dateFilter;
  if (effectiveStaffId) expenseWhere.createdById = effectiveStaffId;
  if (filters.projectId) {
    expenseWhere.property = {
      projectId: filters.projectId,
    };
  }

  const [expensesByCategoryRaw, expensesList] = await Promise.all([
    prisma.expense.groupBy({
      by: ["category"],
      where: expenseWhere,
      _count: { id: true },
      _sum: { amount: true },
    }),
    prisma.expense.findMany({
      where: expenseWhere,
      select: {
        id: true,
        amount: true,
        property: {
          select: {
            projectId: true,
            project: { select: { id: true, name: true } },
          },
        },
      },
    }),
  ]);

  const expensesByCategory = expensesByCategoryRaw.map((item) => ({
    category: item.category,
    count: item._count.id,
    totalAmount: Number(item._sum.amount || 0),
  }));

  const expensesByProjectMap: Record<string, { projectName: string; totalAmount: number; count: number }> = {};
  let totalExpenseAmount = 0;

  expensesList.forEach((exp) => {
    const amt = Number(exp.amount || 0);
    totalExpenseAmount += amt;
    const projId = exp.property?.project?.id || "general";
    const projName = exp.property?.project?.name || "General / Agency Overhead";

    if (!expensesByProjectMap[projId]) {
      expensesByProjectMap[projId] = {
        projectName: projName,
        totalAmount: 0,
        count: 0,
      };
    }
    expensesByProjectMap[projId].totalAmount += amt;
    expensesByProjectMap[projId].count += 1;
  });

  const expensesByProject = Object.values(expensesByProjectMap);

  // 6. Staff workload
  let staffWorkload: any[] = [];
  if (scope === "ALL") {
    const staffMembers = await prisma.user.findMany({
      where: {
        status: "ACTIVE",
        role: { in: ["CALLING_EXECUTIVE", "SALES_PERSON", "SALES_MANAGER", "ADMIN", "SUPER_ADMIN", "STAFF"] },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        _count: {
          select: {
            assignedLeads: true,
            assignedFollowUps: true,
            callLogs: true,
            assignedSiteVisits: true,
            assignedDeals: true,
          },
        },
      },
    });

    staffWorkload = staffMembers.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      role: s.role,
      assignedLeadsCount: s._count.assignedLeads,
      assignedFollowUpsCount: s._count.assignedFollowUps,
      loggedCallsCount: s._count.callLogs,
      scheduledVisitsCount: s._count.assignedSiteVisits,
      activeDealsCount: s._count.assignedDeals,
    }));
  } else {
    const me = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        _count: {
          select: {
            assignedLeads: true,
            assignedFollowUps: true,
            callLogs: true,
            assignedSiteVisits: true,
            assignedDeals: true,
          },
        },
      },
    });

    if (me) {
      staffWorkload = [
        {
          id: me.id,
          name: me.name,
          email: me.email,
          role: me.role,
          assignedLeadsCount: me._count.assignedLeads,
          assignedFollowUpsCount: me._count.assignedFollowUps,
          loggedCallsCount: me._count.callLogs,
          scheduledVisitsCount: me._count.assignedSiteVisits,
          activeDealsCount: me._count.assignedDeals,
        },
      ];
    }
  }

  return {
    summary: {
      totalLeads: totalLeadsCount,
      wonLeads: wonLeadsCount,
      conversionRate: Math.round(conversionRate * 10) / 10,
      pendingFollowUps,
      overdueFollowUps,
      completedFollowUps,
      siteVisitsTotal: siteVisits.total,
      siteVisitsCompleted: siteVisits.completed,
      totalExpenses: totalExpenseAmount,
    },
    funnel: {
      leadsByStage,
      leadsBySource,
      leadsByQualification,
    },
    followUps: {
      pending: pendingFollowUps,
      overdue: overdueFollowUps,
      completed: completedFollowUps,
    },
    siteVisits,
    bookings: {
      byStatus: bookingsByStatus,
      byProject: dealsByProject,
    },
    expenses: {
      totalAmount: totalExpenseAmount,
      byCategory: expensesByCategory,
      byProject: expensesByProject,
    },
    staffWorkload,
  };
}
