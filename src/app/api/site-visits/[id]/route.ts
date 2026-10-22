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

    const existingVisit = await prisma.siteVisit.findUnique({
      where: { id },
      include: {
        lead: { include: { contact: true } },
        property: true,
      },
    });

    if (!existingVisit) {
      return NextResponse.json({ error: "Site visit not found" }, { status: 404 });
    }

    const updated = await prisma.siteVisit.update({
      where: { id },
      data: {
        status: data.status !== undefined ? data.status : undefined,
        buyerFeedback: data.buyerFeedback !== undefined ? data.buyerFeedback : undefined,
        objections: data.objections !== undefined ? data.objections : undefined,
        nextAction: data.nextAction !== undefined ? data.nextAction : undefined,
        notes: data.notes !== undefined ? data.notes : undefined,
      },
    });

    // If marked COMPLETED, advance lead stage to SITE_VISIT_COMPLETED if currently scheduled
    if (data.status === "COMPLETED" && existingVisit.lead.stage === "SITE_VISIT_SCHEDULED") {
      await prisma.lead.update({
        where: { id: existingVisit.leadId },
        data: {
          stage: "SITE_VISIT_COMPLETED",
          nextAction: data.nextAction || existingVisit.lead.nextAction,
        },
      });

      await prisma.leadStageHistory.create({
        data: {
          leadId: existingVisit.leadId,
          fromStage: "SITE_VISIT_SCHEDULED",
          toStage: "SITE_VISIT_COMPLETED",
          reason: `Completed site visit for ${existingVisit.property.name}`,
          changedById: user.id,
        },
      });
    }

    await prisma.activity.create({
      data: {
        leadId: existingVisit.leadId,
        propertyId: existingVisit.propertyId,
        siteVisitId: id,
        userId: user.id,
        type: data.status === "COMPLETED" ? "SITE_VISIT_COMPLETED" : "OTHER",
        description: `Site visit status updated to ${data.status} for ${existingVisit.property.name}${data.buyerFeedback ? ` (Feedback: "${data.buyerFeedback}")` : ""}`,
      },
    });

    // If staff schedules next follow-up right from completing visit
    if (data.nextFollowUpDate) {
      await prisma.followUp.create({
        data: {
          leadId: existingVisit.leadId,
          assignedToId: data.assignedToId || user.id,
          createdById: user.id,
          dueDate: new Date(data.nextFollowUpDate),
          actionType: data.nextFollowUpAction || "CALL",
          description: data.nextFollowUpDesc || `Follow-up after visit to ${existingVisit.property.name}`,
          status: "PENDING",
        },
      });

      await prisma.activity.create({
        data: {
          leadId: existingVisit.leadId,
          userId: user.id,
          type: "FOLLOW_UP_CREATED",
          description: `Scheduled post-visit follow-up: ${data.nextFollowUpAction || "CALL"} on ${new Date(data.nextFollowUpDate).toLocaleDateString()}`,
        },
      });
    }

    return NextResponse.json({ success: true, siteVisit: updated });
  } catch (error: any) {
    console.error("Update site visit error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
