import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "leads", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view leads.` },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const stage = searchParams.get("stage");
    const source = searchParams.get("source");
    const assignedToId = searchParams.get("assignedToId");
    const propertyId = searchParams.get("propertyId");
    const projectId = searchParams.get("projectId");
    const query = searchParams.get("query");
    const callbackDueOnly = searchParams.get("callbackDueOnly") === "true";
    const excludeDnc = searchParams.get("excludeDnc") === "true";

    const scope = getResourceScope(user.role, "leads", "view");
    const where: any = {};

    // 1. Enforce centralized scope rule
    if (scope === "ASSIGNED_ONLY") {
      where.assignedToId = user.id;
    } else if (scope === "ALL") {
      if (assignedToId && assignedToId !== "ALL") {
        where.assignedToId = assignedToId;
      }
    } else {
      return NextResponse.json({ error: "FORBIDDEN: Access denied." }, { status: 403 });
    }

    // 2. Filters
    if (stage && stage !== "ALL") {
      where.stage = stage;
    }

    if (source && source !== "ALL") {
      where.source = source;
    }

    if (propertyId && propertyId !== "ALL") {
      where.propertyInterests = {
        some: { propertyId },
      };
    }

    if (projectId && projectId !== "ALL") {
      where.projectInterests = {
        some: { projectId },
      };
    }

    // Exclude Do Not Call contacts from calling queue when requested
    if (excludeDnc) {
      where.contact = {
        doNotCall: false,
      };
    }

    // Filter for leads with pending callbacks due today or overdue
    if (callbackDueOnly) {
      where.followUps = {
        some: {
          status: "PENDING",
          actionType: "CALL",
          dueDate: {
            lte: new Date(new Date().setHours(23, 59, 59, 999)),
          },
        },
      };
    }

    if (query) {
      where.OR = [
        { contact: { name: { contains: query, mode: "insensitive" } } },
        { contact: { phone: { contains: query, mode: "insensitive" } } },
        { propertyInterests: { some: { property: { name: { contains: query, mode: "insensitive" } } } } },
        { projectInterests: { some: { project: { name: { contains: query, mode: "insensitive" } } } } },
      ];
    }

    const leads = await prisma.lead.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        contact: {
          select: {
            id: true,
            name: true,
            phone: true,
            alternatePhone: true,
            email: true,
            doNotCall: true,
            locality: true,
            city: true,
          },
        },
        assignedTo: { select: { id: true, name: true, role: true } },
        propertyInterests: {
          include: {
            property: { select: { id: true, name: true, askingPrice: true, type: true, status: true } },
          },
        },
        projectInterests: {
          include: {
            project: { select: { id: true, name: true, code: true, locality: true, city: true } },
          },
        },
        siteVisits: {
          orderBy: { scheduledDate: "desc" },
          take: 1,
        },
        followUps: {
          where: { status: "PENDING" },
          orderBy: { dueDate: "asc" },
          take: 5,
        },
        callLogs: {
          orderBy: { callTime: "desc" },
          take: 5,
          include: {
            staff: { select: { id: true, name: true } },
          },
        },
        _count: {
          select: { siteVisits: true, callLogs: true, followUps: true, deals: true },
        },
      },
    });

    return NextResponse.json({ leads });
  } catch (error: any) {
    console.error("GET /api/leads error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "leads", "create")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to create leads.` },
        { status: 403 }
      );
    }

    const data = await req.json();
    let contactId = data.contactId;

    if (!contactId) {
      if (!data.name || !data.phone) {
        return NextResponse.json({ error: "Buyer name and phone are required." }, { status: 400 });
      }

      const cleanPhone = data.phone.trim();
      let contact = await prisma.contact.findFirst({
        where: { phone: cleanPhone },
      });

      if (!contact) {
        contact = await prisma.contact.create({
          data: {
            name: data.name.trim(),
            phone: cleanPhone,
            email: data.email?.trim() || null,
            type: "BUYER",
            address: data.address?.trim() || null,
            assignedToId: data.assignedToId || user.id,
            createdById: user.id,
          },
        });
      }
      contactId = contact.id;
    }

    const lead = await prisma.lead.create({
      data: {
        contactId,
        source: data.source || "PHONE_CALL",
        sourceDetail: data.sourceDetail || null,
        interestedType: data.interestedType || null,
        stage: data.stage || "NEW_LEAD",
        qualificationStatus: data.qualificationStatus || "UNQUALIFIED",
        budgetMin: data.budgetMin ? parseFloat(data.budgetMin) : null,
        budgetMax: data.budgetMax ? parseFloat(data.budgetMax) : null,
        preferredLocation: data.preferredLocation || null,
        preferredConfig: data.preferredConfig || null,
        buyingTimeline: data.buyingTimeline || null,
        purposeOfPurchase: data.purposeOfPurchase || null,
        paymentPreference: data.paymentPreference || null,
        possessionPreference: data.possessionPreference || null,
        customerRemarks: data.customerRemarks || null,
        lastContactDate: new Date(),
        nextAction: data.nextAction || null,
        assignedToId: data.assignedToId || user.id,
        createdById: user.id,
        notes: data.notes || null,
      },
    });

    if (data.propertyIds && Array.isArray(data.propertyIds) && data.propertyIds.length > 0) {
      await prisma.leadPropertyInterest.createMany({
        data: data.propertyIds.map((pid: string) => ({
          leadId: lead.id,
          propertyId: pid,
        })),
        skipDuplicates: true,
      });
    }

    if (data.projectIds && Array.isArray(data.projectIds) && data.projectIds.length > 0) {
      await prisma.leadProjectInterest.createMany({
        data: data.projectIds.map((pid: string) => ({
          leadId: lead.id,
          projectId: pid,
        })),
        skipDuplicates: true,
      });
    }

    await prisma.leadStageHistory.create({
      data: {
        leadId: lead.id,
        fromStage: null,
        toStage: lead.stage,
        reason: "New lead opportunity registered",
        changedById: user.id,
      },
    });

    await prisma.activity.create({
      data: {
        leadId: lead.id,
        userId: user.id,
        type: "LEAD_CREATED",
        description: `Lead registered via ${lead.source.replace("_", " ")}${data.sourceDetail ? ` (${data.sourceDetail})` : ""}`,
      },
    });

    if (data.initialFollowUpDate) {
      await prisma.followUp.create({
        data: {
          leadId: lead.id,
          assignedToId: lead.assignedToId || user.id,
          createdById: user.id,
          dueDate: new Date(data.initialFollowUpDate),
          actionType: data.initialFollowUpType || "CALL",
          description: data.initialFollowUpDesc || "First contact / qualification call",
          status: "PENDING",
        },
      });

      await prisma.activity.create({
        data: {
          leadId: lead.id,
          userId: user.id,
          type: "FOLLOW_UP_CREATED",
          description: `Scheduled initial follow-up for ${new Date(data.initialFollowUpDate).toLocaleDateString()}`,
        },
      });
    }

    return NextResponse.json({ success: true, lead });
  } catch (error: any) {
    console.error("Create lead error:", error);
    return NextResponse.json({ error: error.message || "Failed to create lead" }, { status: 500 });
  }
}
