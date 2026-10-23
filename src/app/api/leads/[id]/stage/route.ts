import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope, isAdministrativeRole } from "@/lib/permissions";
import { isValidStageTransition } from "@/lib/funnel/transitions";
import { FunnelStage } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "leads", "edit")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to change lead stage.` },
        { status: 403 }
      );
    }

    const { id: leadId } = await params;
    const body = await req.json();
    const { targetStage, reason, lostReason } = body;

    if (!targetStage) {
      return NextResponse.json({ error: "Target stage is required." }, { status: 400 });
    }

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: { contact: true },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    // Scoping check
    const scope = getResourceScope(user.role, "leads", "edit");
    if (scope === "ASSIGNED_ONLY" && lead.assignedToId !== user.id) {
      return NextResponse.json(
        { error: "FORBIDDEN: You cannot alter the stage of leads assigned to another agent." },
        { status: 403 }
      );
    }

    const isAdmin = isAdministrativeRole(user.role);

    // 1. Validate stage transition rules
    const validation = isValidStageTransition(lead.stage, targetStage as FunnelStage, isAdmin);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // 2. Require appropriate reason if marking lost/closed
    if ((targetStage === "LOST_CLOSED" || targetStage === "CLOSED_LOST") && !lostReason && !reason) {
      return NextResponse.json(
        { error: "A lost/closed reason is required when moving a lead to Lost / Closed." },
        { status: 400 }
      );
    }

    // 3. Execute stage transition and history logging atomically
    const result = await prisma.$transaction(async (tx) => {
      // Update Lead
      const updatedLead = await tx.lead.update({
        where: { id: leadId },
        data: {
          stage: targetStage as FunnelStage,
          lostReason: targetStage === "LOST_CLOSED" || targetStage === "CLOSED_LOST" ? (lostReason || reason) : lead.lostReason,
          reopenedReason: (lead.stage === "LOST_CLOSED" || lead.stage === "CLOSED_LOST") ? reason : lead.reopenedReason,
          updatedAt: new Date(),
        },
      });

      // Record LeadStageHistory
      await tx.leadStageHistory.create({
        data: {
          leadId,
          fromStage: lead.stage,
          toStage: targetStage as FunnelStage,
          reason: reason || (targetStage === "LOST_CLOSED" ? lostReason : `Moved from ${lead.stage} to ${targetStage}`),
          changedById: user.id,
        },
      });

      // Record Activity
      await tx.activity.create({
        data: {
          leadId,
          userId: user.id,
          type: targetStage === "LOST_CLOSED" ? "LEAD_LOST" : "STAGE_CHANGED",
          description: `Stage changed to ${targetStage.replace(/_/g, " ")}${reason ? ` (${reason})` : ""}`,
        },
      });

      return updatedLead;
    });

    return NextResponse.json({ success: true, lead: result });
  } catch (error: any) {
    console.error("Stage transition error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update lead stage." },
      { status: 500 }
    );
  }
}
