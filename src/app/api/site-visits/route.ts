import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { scheduleSiteVisit } from "@/lib/funnel/siteVisitService";
import { SiteVisitStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "site_visits", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view site visits.` },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const propertyId = searchParams.get("propertyId");
    const leadId = searchParams.get("leadId");
    const staffId = searchParams.get("staffId");

    const scope = getResourceScope(user.role, "site_visits", "view");
    const where: any = {};

    if (scope === "ASSIGNED_ONLY") {
      where.staffId = user.id;
    } else if (staffId && staffId !== "ALL") {
      where.staffId = staffId;
    }

    if (status && status !== "ALL") {
      where.status = status as SiteVisitStatus;
    }

    if (propertyId && propertyId !== "ALL") {
      where.propertyId = propertyId;
    }

    if (leadId && leadId !== "ALL") {
      where.leadId = leadId;
    }

    const visits = await prisma.siteVisit.findMany({
      where,
      orderBy: { scheduledDate: "desc" },
      include: {
        lead: {
          include: {
            contact: { select: { id: true, name: true, phone: true } },
          },
        },
        property: {
          select: {
            id: true,
            name: true,
            address: true,
            locality: true,
            type: true,
            project: { select: { id: true, name: true, code: true } },
          },
        },
        staff: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ visits });
  } catch (error: any) {
    console.error("GET /api/site-visits error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "site_visits", "create")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to schedule site visits.` },
        { status: 403 }
      );
    }

    const data = await req.json();

    if (!data.leadId || !data.propertyId || !data.scheduledDate) {
      return NextResponse.json(
        { error: "Lead ID, Property ID, and Scheduled Date/Time are required." },
        { status: 400 }
      );
    }

    const siteVisit = await scheduleSiteVisit({
      leadId: data.leadId,
      propertyId: data.propertyId,
      staffId: data.staffId || user.id,
      createdById: user.id,
      scheduledDate: data.scheduledDate,
      meetingPoint: data.meetingPoint || null,
      notes: data.notes || null,
      nextAction: data.nextAction || null,
    });

    return NextResponse.json({ success: true, siteVisit });
  } catch (error: any) {
    console.error("Create site visit error:", error);
    const isConflict = error.message && error.message.includes("DUPLICATE_VISIT");
    return NextResponse.json(
      { error: error.message || "Failed to schedule site visit." },
      { status: isConflict ? 400 : 500 }
    );
  }
}
