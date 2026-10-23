import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { MASTER_STAGES } from "@/lib/funnel/transitions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "operational_reports", "view") && !hasPermission(user.role, "leads", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view funnel reports.` },
        { status: 403 }
      );
    }

    const scope = getResourceScope(user.role, "leads", "view");
    const whereLead: any = {};
    if (scope === "ASSIGNED_ONLY") {
      whereLead.assignedToId = user.id;
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // 1. Stage Counts
    const leadsByStageRaw = await prisma.lead.groupBy({
      by: ["stage"],
      where: whereLead,
      _count: { id: true },
    });

    const stageMap = new Map<string, number>();
    leadsByStageRaw.forEach((item) => stageMap.set(item.stage, item._count.id));

    const leadsByStage = MASTER_STAGES.map((s) => ({
      stage: s.id,
      label: s.label,
      order: s.order,
      category: s.category,
      count: stageMap.get(s.id) || 0,
    }));

    // 2. Operational Health Metrics
    const totalLeads = await prisma.lead.count({ where: whereLead });

    const leadsRequiringFollowUp = await prisma.lead.count({
      where: {
        ...whereLead,
        stage: { notIn: ["BOOKING_WON", "LOST_CLOSED", "CLOSED_WON", "CLOSED_LOST"] },
        followUps: {
          some: { status: "PENDING" },
        },
      },
    });

    const overdueFollowUps = await prisma.followUp.count({
      where: {
        status: "PENDING",
        dueDate: { lt: startOfToday },
        ...(scope === "ASSIGNED_ONLY" ? { assignedToId: user.id } : {}),
      },
    });

    // 3. Stage Transitions Activity (Past 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
    const recentTransitions = await prisma.leadStageHistory.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        ...(scope === "ASSIGNED_ONLY" ? { lead: { assignedToId: user.id } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        lead: {
          select: {
            id: true,
            contact: { select: { name: true, phone: true } },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      metrics: {
        totalLeads,
        leadsRequiringFollowUp,
        overdueFollowUps,
      },
      leadsByStage,
      recentTransitions: recentTransitions.map((t) => ({
        id: t.id,
        leadId: t.leadId,
        buyerName: t.lead.contact.name,
        fromStage: t.fromStage,
        toStage: t.toStage,
        reason: t.reason,
        timestamp: t.createdAt.toISOString(),
      })),
    });
  } catch (error: any) {
    console.error("Funnel metrics error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
