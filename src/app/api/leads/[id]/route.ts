import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "leads", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view leads.` },
        { status: 403 }
      );
    }

    const { id } = await params;

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        contact: true,
        assignedTo: { select: { id: true, name: true, email: true, role: true } },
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
        projectInterests: {
          include: {
            project: {
              select: {
                id: true,
                name: true,
                code: true,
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
          include: { staff: { select: { id: true, name: true } } },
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

    // Direct-ID Access Scoping Check: enforce ASSIGNED_ONLY vs ALL
    const scope = getResourceScope(user.role, "leads", "view");
    if (scope === "ASSIGNED_ONLY" && lead.assignedToId !== user.id) {
      return NextResponse.json(
        { error: "FORBIDDEN: You do not have access to view this lead record." },
        { status: 403 }
      );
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

    if (!hasPermission(user.role, "leads", "edit")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to edit leads.` },
        { status: 403 }
      );
    }

    const { id } = await params;
    const data = await req.json();

    const existingLead = await prisma.lead.findUnique({
      where: { id },
      include: { contact: true },
    });

    if (!existingLead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // Scoping check
    const scope = getResourceScope(user.role, "leads", "edit");
    if (scope === "ASSIGNED_ONLY" && existingLead.assignedToId !== user.id) {
      return NextResponse.json(
        { error: "FORBIDDEN: You cannot edit leads assigned to another staff member." },
        { status: 403 }
      );
    }

    // Reassignment check
    if (data.assignedToId && data.assignedToId !== existingLead.assignedToId) {
      if (!hasPermission(user.role, "leads", "assign")) {
        return NextResponse.json({ error: "FORBIDDEN: You lack permission to reassign leads." }, { status: 403 });
      }

      await prisma.leadAssignmentHistory.create({
        data: {
          leadId: id,
          assignedFromId: existingLead.assignedToId,
          assignedToId: data.assignedToId,
          assignedById: user.id,
          reason: data.assignmentReason || "Lead reassigned via lead detail page",
        },
      });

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
      if (data.stage === "CLOSED_LOST" && !data.lostReason) {
        return NextResponse.json({ error: "A lost reason is required to mark a lead as Closed Lost." }, { status: 400 });
      }

      const wasTerminal = existingLead.stage === "CLOSED_WON" || existingLead.stage === "CLOSED_LOST" || existingLead.stage === "LOST_CLOSED";
      if (wasTerminal && !hasPermission(user.role, "leads", "delete")) {
        return NextResponse.json({ error: "Only administrators can reopen a closed or terminal lead." }, { status: 403 });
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
          type: data.stage === "CLOSED_LOST" || data.stage === "LOST_CLOSED" ? "LEAD_LOST" : "STAGE_CHANGED",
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
        paymentPreference: data.paymentPreference !== undefined ? data.paymentPreference : undefined,
        possessionPreference: data.possessionPreference !== undefined ? data.possessionPreference : undefined,
        customerRemarks: data.customerRemarks !== undefined ? data.customerRemarks : undefined,
        nextAction: data.nextAction !== undefined ? data.nextAction : undefined,
        lostReason: data.lostReason !== undefined ? data.lostReason : undefined,
        reopenedReason: data.reopenedReason !== undefined ? data.reopenedReason : undefined,
        assignedToId: data.assignedToId !== undefined ? data.assignedToId : undefined,
        notes: data.notes !== undefined ? data.notes : undefined,
        lastContactDate: new Date(),
      },
    });

    if (data.propertyIds && Array.isArray(data.propertyIds)) {
      await prisma.leadPropertyInterest.deleteMany({ where: { leadId: id } });
      await prisma.leadPropertyInterest.createMany({
        data: data.propertyIds.map((pid: string) => ({
          leadId: id,
          propertyId: pid,
        })),
      });
    }

    if (data.projectIds && Array.isArray(data.projectIds)) {
      await prisma.leadProjectInterest.deleteMany({ where: { leadId: id } });
      await prisma.leadProjectInterest.createMany({
        data: data.projectIds.map((pid: string) => ({
          leadId: id,
          projectId: pid,
        })),
      });
    }

    return NextResponse.json({ success: true, lead: updated });
  } catch (error: any) {
    console.error("PUT /api/leads/[id] error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
