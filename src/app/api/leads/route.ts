import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const stage = searchParams.get("stage");
    const source = searchParams.get("source");
    const assignedToId = searchParams.get("assignedToId");
    const propertyId = searchParams.get("propertyId");
    const query = searchParams.get("query");

    const where: any = {};

    if (user.role !== "OWNER") {
      where.assignedToId = user.id;
    } else if (assignedToId && assignedToId !== "ALL") {
      where.assignedToId = assignedToId;
    }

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

    if (query) {
      where.OR = [
        { contact: { name: { contains: query, mode: "insensitive" } } },
        { contact: { phone: { contains: query, mode: "insensitive" } } },
        { propertyInterests: { some: { property: { name: { contains: query, mode: "insensitive" } } } } },
      ];
    }

    const leads = await prisma.lead.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        contact: { select: { id: true, name: true, phone: true, email: true } },
        assignedTo: { select: { id: true, name: true } },
        propertyInterests: {
          include: {
            property: { select: { id: true, name: true, askingPrice: true, type: true, status: true } },
          },
        },
        siteVisits: {
          orderBy: { scheduledDate: "desc" },
          take: 1,
        },
        followUps: {
          where: { status: "PENDING" },
          orderBy: { dueDate: "asc" },
          take: 1,
        },
        _count: {
          select: { siteVisits: true, callLogs: true, followUps: true, deals: true },
        },
      },
    });

    return NextResponse.json({ leads });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    let contactId = data.contactId;

    // If contactId is not provided, find or create Contact
    if (!contactId) {
      if (!data.name || !data.phone) {
        return NextResponse.json({ error: "Buyer name and phone are required." }, { status: 400 });
      }

      // Check if contact already exists with this phone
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
        lastContactDate: new Date(),
        nextAction: data.nextAction || null,
        assignedToId: data.assignedToId || user.id,
        createdById: user.id,
        notes: data.notes || null,
      },
    });

    // Link Property Interests if provided
    if (data.propertyIds && Array.isArray(data.propertyIds) && data.propertyIds.length > 0) {
      await prisma.leadPropertyInterest.createMany({
        data: data.propertyIds.map((pid: string) => ({
          leadId: lead.id,
          propertyId: pid,
        })),
        skipDuplicates: true,
      });
    }

    // Record initial stage history
    await prisma.leadStageHistory.create({
      data: {
        leadId: lead.id,
        fromStage: null,
        toStage: lead.stage,
        reason: "New lead opportunity registered",
        changedById: user.id,
      },
    });

    // Record Activity
    await prisma.activity.create({
      data: {
        leadId: lead.id,
        userId: user.id,
        type: "LEAD_CREATED",
        description: `Lead registered via ${lead.source.replace("_", " ")}${data.sourceDetail ? ` (${data.sourceDetail})` : ""}`,
      },
    });

    // Optional initial follow-up creation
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
