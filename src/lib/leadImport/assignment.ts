import { prisma } from "@/lib/prisma";
import { User, Role } from "@prisma/client";

export type AssignmentMode = "MANUAL" | "EVEN_DISTRIBUTION" | "SINGLE_USER";

export interface AssignmentTarget {
  id: string;
  name: string;
  role: Role;
  assignedCount?: number;
}

/**
 * Validates staff eligibility for receiving lead assignments.
 * Eligible roles: SALES_PERSON, CALLING_EXECUTIVE, SALES_MANAGER, ADMIN, SUPER_ADMIN, OWNER, STAFF.
 * Must be status === 'ACTIVE'.
 */
export async function getEligibleStaff(filterStaffIds?: string[]): Promise<AssignmentTarget[]> {
  const whereClause: any = {
    status: "ACTIVE",
    role: {
      in: [
        "CALLING_EXECUTIVE",
        "SALES_PERSON",
        "SALES_MANAGER",
        "ADMIN",
        "SUPER_ADMIN",
        "OWNER",
        "STAFF",
      ],
    },
  };

  if (filterStaffIds && filterStaffIds.length > 0) {
    whereClause.id = { in: filterStaffIds };
  }

  const staff = await prisma.user.findMany({
    where: whereClause,
    select: {
      id: true,
      name: true,
      role: true,
      _count: {
        select: {
          assignedLeads: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  return staff.map((s) => ({
    id: s.id,
    name: s.name,
    role: s.role,
    assignedCount: s._count.assignedLeads,
  }));
}

export interface DistributedAssignmentPlan {
  leadIndex: number;
  assignedStaffId: string;
  assignedStaffName: string;
}

/**
 * Calculates a deterministic round-robin / even distribution across eligible staff members.
 * Sorts staff deterministically by current active load (assignedCount ascending) and name,
 * ensuring staff with fewer active leads receive new leads first, balancing distribution.
 */
export function calculateEvenDistribution(
  leadCount: number,
  eligibleStaff: AssignmentTarget[]
): DistributedAssignmentPlan[] {
  if (eligibleStaff.length === 0) {
    throw new Error("No eligible active staff members available for lead distribution.");
  }

  if (leadCount <= 0) return [];

  // Deterministic copy sorted by assignedCount asc, then name asc
  const pool = [...eligibleStaff].sort((a, b) => {
    const countA = a.assignedCount || 0;
    const countB = b.assignedCount || 0;
    if (countA !== countB) return countA - countB;
    return a.name.localeCompare(b.name);
  });

  const plan: DistributedAssignmentPlan[] = [];

  for (let i = 0; i < leadCount; i++) {
    const staffIndex = i % pool.length;
    const chosen = pool[staffIndex];
    plan.push({
      leadIndex: i,
      assignedStaffId: chosen.id,
      assignedStaffName: chosen.name,
    });
  }

  return plan;
}
