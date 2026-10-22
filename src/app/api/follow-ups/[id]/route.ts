import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const data = await req.json();

    const existing = await prisma.followUp.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Follow-up not found" }, { status: 404 });
    }

    if (user.role !== "OWNER" && existing.assignedToId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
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

    if (existing.leadId && data.status === "COMPLETED") {
      await prisma.activity.create({
        data: {
          leadId: existing.leadId,
          userId: user.id,
          type: "FOLLOW_UP_COMPLETED",
          description: `Completed follow-up: ${existing.description}${data.outcomeNotes ? ` - Outcome: "${data.outcomeNotes}"` : ""}`,
        },
      });
    }

    // Schedule next action if requested
    if (data.nextFollowUpDate && existing.leadId) {
      await prisma.followUp.create({
        data: {
          leadId: existing.leadId,
          assignedToId: data.nextAssignedToId || user.id,
          createdById: user.id,
          dueDate: new Date(data.nextFollowUpDate),
          actionType: data.nextActionType || "CALL",
          description: data.nextDescription || "Subsequent client follow-up",
          status: "PENDING",
        },
      });

      await prisma.activity.create({
        data: {
          leadId: existing.leadId,
          userId: user.id,
          type: "FOLLOW_UP_CREATED",
          description: `Scheduled next follow-up for ${new Date(data.nextFollowUpDate).toLocaleDateString()}`,
        },
      });
    }

    return NextResponse.json({ success: true, followUp: updated });
  } catch (error: any) {
    console.error("Update follow-up error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
