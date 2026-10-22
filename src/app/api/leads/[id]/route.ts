import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        contact: true,
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true } },
        propertyInterests: {
          include: {
            property: {
              select: {
                id: true,
                name: true,
                type: true,
                askingPrice: true,
                locality: true,
                city: true,
                status: true,
              },
            },
          },
        },
        stageHistory: {
          orderBy: { createdAt: "desc" },
        },
        callLogs: {
          include: { staff: { select: { name: true } } },
          orderBy: { callTime: "desc" },
        },
        siteVisits: {
          include: {
            property: { select: { id: true, name: true } },
            staff: { select: { name: true } },
          },
          orderBy: { scheduledDate: "desc" },
        },
        followUps: {
          include: {
            assignedTo: { select: { name: true } },
          },
          orderBy: { dueDate: "asc" },
        },
        deals: {
          include: {
            property: { select: { id: true, name: true, status: true } },
            assignedTo: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        activities: {
          include: {
            user: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (user.role !== "OWNER" && lead.assignedToId !== user.id) {
      // Staff can view leads if permitted, or restricted to assigned
    }

    return NextResponse.json({ lead });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const data = await req.json();

    const existingLead = await prisma.lead.findUnique({
      where: { id },
      include: { contact: true },
    });

    if (!existingLead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // Role check: Only Owner can reassign leads or reopen closed leads
    if (data.assignedToId && data.assignedToId !== existingLead.assignedToId) {
      if (user.role !== "OWNER") {
        return NextResponse.json({ error: "Only owners can reassign leads." }, { status: 403 });
      }
      await prisma.activity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: "LEAD_REASSIGNED",
          description: `Lead reassigned to staff ID ${data.assignedToId}`,
        },
      });
    }

    // Stage change tracking
    const isStageChanging = data.stage && data.stage !== existingLead.stage;
    if (isStageChanging) {
      // If closing as lost, reason is mandatory
      if (data.stage === "CLOSED_LOST" && !data.lostReason) {
        return NextResponse.json({ error: "A lost reason is required to mark a lead as Closed Lost." }, { status: 400 });
      }

      // If reopening a terminal lead (CLOSED_WON or CLOSED_LOST), owner permission & audit record required
      const wasTerminal = existingLead.stage === "CLOSED_WON" || existingLead.stage === "CLOSED_LOST";
      if (wasTerminal && user.role !== "OWNER") {
        return NextResponse.json({ error: "Only agency owners can reopen a closed lead." }, { status: 403 });
      }

      await prisma.leadStageHistory.create({
        data: {
          leadId: id,
          fromStage: existingLead.stage,
          toStage: data.stage,
          reason: data.stageReason || (data.stage === "CLOSED_LOST" ? data.lostReason : "Stage transition updated"),
          changedById: user.id,
        },
      });

      await prisma.activity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: data.stage === "CLOSED_LOST" ? "LEAD_LOST" : "STAGE_CHANGED",
          description: `Stage changed from ${existingLead.stage} to ${data.stage}${data.lostReason ? ` (Reason: ${data.lostReason})` : ""}`,
        },
      });
    }

    const updated = await prisma.lead.update({
      where: { id },
      data: {
        stage: data.stage !== undefined ? data.stage : undefined,
        qualificationStatus: data.qualificationStatus !== undefined ? data.qualificationStatus : undefined,
        budgetMin: data.budgetMin !== undefined ? (data.budgetMin ? parseFloat(data.budgetMin) : null) : undefined,
        budgetMax: data.budgetMax !== undefined ? (data.budgetMax ? parseFloat(data.budgetMax) : null) : undefined,
        preferredLocation: data.preferredLocation !== undefined ? data.preferredLocation : undefined,
        preferredConfig: data.preferredConfig !== undefined ? data.preferredConfig : undefined,
        buyingTimeline: data.buyingTimeline !== undefined ? data.buyingTimeline : undefined,
        purposeOfPurchase: data.purposeOfPurchase !== undefined ? data.purposeOfPurchase : undefined,
        nextAction: data.nextAction !== undefined ? data.nextAction : undefined,
        lostReason: data.lostReason !== undefined ? data.lostReason : undefined,
        reopenedReason: data.reopenedReason !== undefined ? data.reopenedReason : undefined,
        assignedToId: data.assignedToId !== undefined ? data.assignedToId : undefined,
        notes: data.notes !== undefined ? data.notes : undefined,
        lastContactDate: new Date(),
      },
    });

    // Update Property links if passed
    if (data.propertyIds && Array.isArray(data.propertyIds)) {
      await prisma.leadPropertyInterest.deleteMany({ where: { leadId: id } });
      await prisma.leadPropertyInterest.createMany({
        data: data.propertyIds.map((pid: string) => ({
          leadId: id,
          propertyId: pid,
        })),
      });

      await prisma.activity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: "PROPERTY_LINKED",
          description: `Updated linked property preferences (${data.propertyIds.length} properties)`,
        },
      });
    }

    return NextResponse.json({ success: true, lead: updated });
  } catch (error: any) {
    console.error("Update lead error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
