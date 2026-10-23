import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { FollowUpStatus, FollowUpActionType } from "@prisma/client";
import { scheduleOrMergeFollowUp } from "@/lib/funnel/followUpService";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "tasks", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view follow-ups.` },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const assignedToId = searchParams.get("assignedToId");
    const view = searchParams.get("view"); // "mine", "today", "overdue", "upcoming", "completed", "all"
    const actionType = searchParams.get("actionType");

    const scope = getResourceScope(user.role, "tasks", "view");
    const where: any = {};

    if (scope === "ASSIGNED_ONLY" || view === "mine") {
      where.assignedToId = user.id;
    } else if (scope === "ALL" && assignedToId && assignedToId !== "ALL") {
      where.assignedToId = assignedToId;
    }

    if (status && status !== "ALL") {
      where.status = status as FollowUpStatus;
    }

    if (actionType && actionType !== "ALL") {
      where.actionType = actionType as FollowUpActionType;
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (view === "today") {
      where.dueDate = { gte: startOfToday, lte: endOfToday };
      where.status = "PENDING";
    } else if (view === "overdue") {
      where.dueDate = { lt: startOfToday };
      where.status = "PENDING";
    } else if (view === "upcoming") {
      where.dueDate = { gt: endOfToday };
      where.status = "PENDING";
    } else if (view === "completed") {
      where.status = "COMPLETED";
    }

    const followUps = await prisma.followUp.findMany({
      where,
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      include: {
        lead: {
          include: {
            contact: {
              select: {
                id: true,
                name: true,
                phone: true,
                doNotCall: true,
              },
            },
            projectInterests: {
              include: { project: { select: { id: true, name: true, code: true } } },
              take: 1,
            },
            propertyInterests: {
              include: { property: { select: { id: true, name: true } } },
              take: 1,
            },
          },
        },
        assignedTo: { select: { id: true, name: true, role: true } },
      },
    });

    return NextResponse.json({ followUps });
  } catch (error: any) {
    console.error("GET /api/follow-ups error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "tasks", "create")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to create follow-ups.` },
        { status: 403 }
      );
    }

    const data = await req.json();

    if (!data.dueDate || !data.description) {
      return NextResponse.json(
        { error: "Due date and description are required for a follow-up." },
        { status: 400 }
      );
    }

    const result = await scheduleOrMergeFollowUp({
      leadId: data.leadId || null,
      assignedToId: data.assignedToId || user.id,
      createdById: user.id,
      dueDate: data.dueDate,
      actionType: data.actionType || FollowUpActionType.CALL,
      description: data.description,
    });

    return NextResponse.json({
      success: true,
      followUp: result.followUp,
      wasMerged: result.wasMerged,
    });
  } catch (error: any) {
    console.error("POST /api/follow-ups error:", error);
    const isDnc = error.message && error.message.includes("DNC_RESTRICTION");
    return NextResponse.json(
      { error: error.message },
      { status: isDnc ? 400 : 500 }
    );
  }
}
