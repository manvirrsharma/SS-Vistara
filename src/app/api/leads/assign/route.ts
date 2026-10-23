import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { getEligibleStaff, calculateEvenDistribution, AssignmentMode } from "@/lib/leadImport/assignment";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    // Verify permission to assign leads
    if (!hasPermission(user.role, "leads", "assign")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to assign leads.` },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      leadIds,
      mode,
      targetStaffId,
      filterStaffIds,
      reason,
    }: {
      leadIds: string[];
      mode: AssignmentMode;
      targetStaffId?: string;
      filterStaffIds?: string[];
      reason?: string;
    } = body;

    if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json({ error: "No lead IDs provided for assignment." }, { status: 400 });
    }

    // Verify existence of all target leads
    const leads = await prisma.lead.findMany({
      where: { id: { in: leadIds } },
      select: { id: true, assignedToId: true },
    });

    if (leads.length === 0) {
      return NextResponse.json({ error: "None of the specified leads exist." }, { status: 404 });
    }

    let assignments: { leadId: string; newStaffId: string }[] = [];

    if (mode === "SINGLE_USER" || mode === "MANUAL") {
      if (!targetStaffId) {
        return NextResponse.json(
          { error: "Target staff member ID is required for single user assignment." },
          { status: 400 }
        );
      }

      // Verify recipient eligibility
      const targetUser = await prisma.user.findFirst({
        where: { id: targetStaffId, status: "ACTIVE" },
      });
      if (!targetUser) {
        return NextResponse.json(
          { error: "Selected staff member is inactive or does not exist." },
          { status: 400 }
        );
      }

      assignments = leads.map((l) => ({
        leadId: l.id,
        newStaffId: targetStaffId,
      }));
    } else if (mode === "EVEN_DISTRIBUTION") {
      const eligibleStaff = await getEligibleStaff(filterStaffIds);
      if (eligibleStaff.length === 0) {
        return NextResponse.json(
          { error: "No eligible active staff members available for round-robin distribution." },
          { status: 400 }
        );
      }

      const plan = calculateEvenDistribution(leads.length, eligibleStaff);
      assignments = leads.map((l, index) => ({
        leadId: l.id,
        newStaffId: plan[index].assignedStaffId,
      }));
    } else {
      return NextResponse.json({ error: `Unsupported assignment mode '${mode}'.` }, { status: 400 });
    }

    // Execute updates and history logging in atomic transaction
    const updatedCount = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (const assignment of assignments) {
        const currentLead = leads.find((l) => l.id === assignment.leadId);
        if (!currentLead) continue;

        const previousOwnerId = currentLead.assignedToId;

        // Skip if already assigned to the same user
        if (previousOwnerId === assignment.newStaffId) {
          continue;
        }

        // 1. Update Lead assignedToId
        await tx.lead.update({
          where: { id: assignment.leadId },
          data: {
            assignedToId: assignment.newStaffId,
            updatedAt: new Date(),
          },
        });

        // 2. Insert LeadAssignmentHistory record
        await tx.leadAssignmentHistory.create({
          data: {
            leadId: assignment.leadId,
            assignedFromId: previousOwnerId,
            assignedToId: assignment.newStaffId,
            assignedById: user.id,
            reason: reason || (mode === "EVEN_DISTRIBUTION" ? "Even round-robin bulk distribution" : "Bulk staff reassignment"),
          },
        });

        // 3. Record Activity log
        await tx.activity.create({
          data: {
            leadId: assignment.leadId,
            userId: user.id,
            type: "LEAD_REASSIGNED",
            description: `Lead reassigned to staff member (${mode.toLowerCase()})`,
          },
        });

        count++;
      }
      return count;
    });

    return NextResponse.json({
      success: true,
      message: `Successfully assigned ${updatedCount} leads.`,
      updatedCount,
    });
  } catch (error: any) {
    console.error("Bulk assign leads error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to assign leads." },
      { status: 500 }
    );
  }
}
