import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const propertyId = searchParams.get("propertyId");

    const where: any = {};
    if (user.role !== "OWNER") {
      where.staffId = user.id;
    }
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (propertyId && propertyId !== "ALL") {
      where.propertyId = propertyId;
    }

    const visits = await prisma.siteVisit.findMany({
      where,
      orderBy: { scheduledDate: "asc" },
      include: {
        lead: {
          include: {
            contact: { select: { id: true, name: true, phone: true } },
          },
        },
        property: { select: { id: true, name: true, address: true, locality: true } },
        staff: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ visits });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.leadId || !data.propertyId || !data.scheduledDate) {
      return NextResponse.json(
        { error: "Lead ID, Property ID and Scheduled Date/Time are required." },
        { status: 400 }
      );
    }

    const lead = await prisma.lead.findUnique({
      where: { id: data.leadId },
      include: { contact: true },
    });

    const property = await prisma.property.findUnique({
      where: { id: data.propertyId },
    });

    if (!lead || !property) {
      return NextResponse.json({ error: "Lead or Property not found." }, { status: 404 });
    }

    const siteVisit = await prisma.siteVisit.create({
      data: {
        leadId: data.leadId,
        propertyId: data.propertyId,
        staffId: data.staffId || user.id,
        scheduledDate: new Date(data.scheduledDate),
        status: data.status || "SCHEDULED",
        notes: data.notes || null,
        nextAction: data.nextAction || null,
      },
    });

    // Ensure property is in lead's interested list
    await prisma.leadPropertyInterest.upsert({
      where: {
        leadId_propertyId: {
          leadId: data.leadId,
          propertyId: data.propertyId,
        },
      },
      update: {},
      create: {
        leadId: data.leadId,
        propertyId: data.propertyId,
      },
    });

    // Advance stage to SITE_VISIT_SCHEDULED if currently earlier
    if (lead.stage === "NEW_LEAD" || lead.stage === "QUALIFICATION" || lead.stage === "CONTACTED") {
      await prisma.lead.update({
        where: { id: lead.id },
        data: { stage: "SITE_VISIT_SCHEDULED" },
      });

      await prisma.leadStageHistory.create({
        data: {
          leadId: lead.id,
          fromStage: lead.stage,
          toStage: "SITE_VISIT_SCHEDULED",
          reason: `Site visit scheduled for ${property.name}`,
          changedById: user.id,
        },
      });
    }

    // Record activity
    await prisma.activity.create({
      data: {
        leadId: lead.id,
        propertyId: property.id,
        siteVisitId: siteVisit.id,
        userId: user.id,
        type: "SITE_VISIT_SCHEDULED",
        description: `Scheduled site visit for ${property.name} on ${new Date(data.scheduledDate).toLocaleString()}`,
      },
    });

    return NextResponse.json({ success: true, siteVisit });
  } catch (error: any) {
    console.error("Create site visit error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
