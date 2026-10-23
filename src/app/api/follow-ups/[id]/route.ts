import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { FollowUpActionType } from "@prisma/client";
import { scheduleOrMergeFollowUp } from "@/lib/funnel/followUpService";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "tasks", "edit")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to edit follow-ups.` },
        { status: 403 }
      );
    }

    const { id } = await params;
    const data = await req.json();

    const existing = await prisma.followUp.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Follow-up not found" }, { status: 404 });
    }

    // Scoping check
    const scope = getResourceScope(user.role, "tasks", "edit");
    if (scope === "ASSIGNED_ONLY" && existing.assignedToId !== user.id) {
      return NextResponse.json({ error: "FORBIDDEN: You cannot modify tasks assigned to another staff member." }, { status: 403 });
    }

    const updated = await prisma.followUp.update({
      where: { id },
      data: {
        status: data.status !== undefined ? data.status : undefined,
        outcomeNotes: data.outcomeNotes !== undefined ? data.outcomeNotes : undefined,
        completedAt: data.status === "COMPLETED" ? new Date() : undefined,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        assignedToId: data.assignedToId !== undefined ? data.assignedToId : undefined,
      },
    });

    if (existing.leadId) {
      if (data.status === "COMPLETED") {
        await prisma.activity.create({
          data: {
            leadId: existing.leadId,
            userId: user.id,
            type: "FOLLOW_UP_COMPLETED",
            description: `Completed follow-up: ${existing.description}${data.outcomeNotes ? ` - Outcome: "${data.outcomeNotes}"` : ""}`,
          },
        });
      } else if (data.status === "CANCELLED") {
        await prisma.activity.create({
          data: {
            leadId: existing.leadId,
            userId: user.id,
            type: "OTHER",
            description: `Cancelled follow-up: ${existing.description}${data.outcomeNotes ? ` - Reason: "${data.outcomeNotes}"` : ""}`,
          },
        });
      }
    }

    // Schedule next action if requested with DNC check and deduplication
    let nextFollowUp = null;
    let nextWasMerged = false;
    if (data.nextFollowUpDate && existing.leadId) {
      const scheduleResult = await scheduleOrMergeFollowUp({
        leadId: existing.leadId,
        assignedToId: data.nextAssignedToId || user.id,
        createdById: user.id,
        dueDate: data.nextFollowUpDate,
        actionType: (data.nextActionType as FollowUpActionType) || FollowUpActionType.CALL,
        description: data.nextDescription || "Subsequent client follow-up",
      });
      nextFollowUp = scheduleResult.followUp;
      nextWasMerged = scheduleResult.wasMerged;
    }

    return NextResponse.json({
      success: true,
      followUp: updated,
      nextFollowUp,
      nextWasMerged,
    });
  } catch (error: any) {
    console.error("PUT /api/follow-ups/[id] error:", error);
    const isDnc = error.message && error.message.includes("DNC_RESTRICTION");
    return NextResponse.json(
      { error: error.message },
      { status: isDnc ? 400 : 500 }
    );
  }
}
