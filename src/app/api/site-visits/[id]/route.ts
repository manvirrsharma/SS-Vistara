import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { updateSiteVisitOutcome } from "@/lib/funnel/siteVisitService";
import { SiteVisitStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "site_visits", "edit")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to update site visits.` },
        { status: 403 }
      );
    }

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
      return NextResponse.json({ error: "Site visit not found." }, { status: 404 });
    }

    // Record scoping check
    const scope = getResourceScope(user.role, "site_visits", "edit");
    if (scope === "ASSIGNED_ONLY" && existingVisit.staffId !== user.id) {
      return NextResponse.json(
        { error: "FORBIDDEN: You cannot alter site visits assigned to another staff member." },
        { status: 403 }
      );
    }

    const updated = await updateSiteVisitOutcome({
      visitId: id,
      actorId: user.id,
      status: (data.status as SiteVisitStatus) || existingVisit.status,
      buyerFeedback: data.buyerFeedback !== undefined ? data.buyerFeedback : undefined,
      objections: data.objections !== undefined ? data.objections : undefined,
      budgetMatch: data.budgetMatch !== undefined ? data.budgetMatch : undefined,
      likesDislikes: data.likesDislikes !== undefined ? data.likesDislikes : undefined,
      nextAction: data.nextAction !== undefined ? data.nextAction : undefined,
      notes: data.notes !== undefined ? data.notes : undefined,
    });

    return NextResponse.json({ success: true, siteVisit: updated });
  } catch (error: any) {
    console.error("Update site visit error:", error);
    return NextResponse.json({ error: error.message || "Failed to update site visit." }, { status: 500 });
  }
}
