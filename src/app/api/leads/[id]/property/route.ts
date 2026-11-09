import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, isAdministrativeRole } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id: leadId } = await params;
    const body = await req.json();
    const { propertyIds, reason } = body;

    // Check if user has admin privileges or lead edit permission
    const isAdmin = isAdministrativeRole(user.role);
    if (!isAdmin && !hasPermission(user.role, "leads", "edit")) {
      return NextResponse.json(
        { error: "FORBIDDEN: Only administrators or authorized managers can change property associations for running leads." },
        { status: 403 }
      );
    }

    if (!Array.isArray(propertyIds)) {
      return NextResponse.json(
        { error: "propertyIds must be an array of property UUIDs." },
        { status: 400 }
      );
    }

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: {
        contact: true,
        propertyInterests: {
          include: { property: { select: { id: true, name: true } } },
        },
      },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const oldPropertyNames = lead.propertyInterests.map((p) => p.property.name).join(", ") || "None";

    // Atomically replace property interests and write to timeline history
    const result = await prisma.$transaction(async (tx) => {
      // 1. Clear existing property interests
      await tx.leadPropertyInterest.deleteMany({
        where: { leadId },
      });

      // 2. Insert new property links
      if (propertyIds.length > 0) {
        await tx.leadPropertyInterest.createMany({
          data: propertyIds.map((pid: string) => ({
            leadId,
            propertyId: pid,
          })),
        });
      }

      // Fetch new property names for audit trail
      const newProps = await tx.property.findMany({
        where: { id: { in: propertyIds } },
        select: { id: true, name: true },
      });
      const newPropertyNames = newProps.map((p) => p.name).join(", ") || "None";

      // 3. Save to lead history / timeline activity
      await tx.activity.create({
        data: {
          leadId,
          userId: user.id,
          type: "PROPERTY_LINKED",
          description: `Admin changed property from [${oldPropertyNames}] to [${newPropertyNames}]${reason ? ` (Reason: ${reason})` : ""}`,
        },
      });

      return newProps;
    });

    return NextResponse.json({
      success: true,
      properties: result,
      message: "Lead property association updated successfully.",
    });
  } catch (error: any) {
    console.error("PUT /api/leads/[id]/property error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update lead properties." },
      { status: 500 }
    );
  }
}
