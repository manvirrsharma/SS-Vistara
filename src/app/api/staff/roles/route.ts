import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, isAdministrativeRole, PERMISSION_MATRIX } from "@/lib/permissions";
import { Role } from "@prisma/client";

// GET: Returns list of staff with their roles, plus the system permission matrix definition
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const canViewStaff = hasPermission(user.role, "staff", "view");
    if (!canViewStaff) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const staffMembers = await prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        jobTitle: true,
        employeeProfile: {
          select: {
            employeeId: true,
            designation: true,
            department: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const isOwner = isAdministrativeRole(user.role);

    return NextResponse.json({
      staffMembers,
      matrix: PERMISSION_MATRIX,
      canManageRoles: isOwner,
    });
  } catch (error: any) {
    console.error("Staff Roles API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// PATCH: Update a staff member's role (Super Admin / Admin / Owner only)
export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isAdministrativeRole(user.role)) {
      return NextResponse.json({ error: "Forbidden: Only administrators can update roles." }, { status: 403 });
    }

    const body = await request.json();
    const { targetUserId, newRole } = body;

    if (!targetUserId || !newRole) {
      return NextResponse.json({ error: "Missing targetUserId or newRole" }, { status: 400 });
    }

    // Verify valid role
    if (!Object.keys(PERMISSION_MATRIX).includes(newRole)) {
      return NextResponse.json({ error: "Invalid role specified" }, { status: 400 });
    }

    // Prevent demoting primary owner if only one exists
    if (targetUserId === user.id && newRole !== "OWNER" && newRole !== "SUPER_ADMIN" && user.role === "OWNER") {
      return NextResponse.json({ error: "Cannot demote your own primary owner account." }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { role: newRole as Role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        jobTitle: true,
      },
    });

    return NextResponse.json({
      success: true,
      user: updated,
      message: `Role for ${updated.name} updated to ${updated.role} successfully.`,
    });
  } catch (error: any) {
    console.error("Staff Role Update error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
