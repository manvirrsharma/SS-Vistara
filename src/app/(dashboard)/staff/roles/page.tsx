import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/StatusBadge";
import { hasPermission, isAdministrativeRole, PERMISSION_MATRIX } from "@/lib/permissions";
import { RolesPermissionMatrixClient } from "./RolesPermissionMatrixClient";

export default async function RolesAndPermissionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (!hasPermission(user.role, "staff", "view")) {
    redirect("/dashboard");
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

  const canManageRoles = isAdministrativeRole(user.role);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & Permissions Management"
        subtitle="Manage employee access tiers, role assignments, and granular data access matrix"
      />

      <RolesPermissionMatrixClient
        initialStaff={staffMembers}
        matrix={PERMISSION_MATRIX}
        canManageRoles={canManageRoles}
        currentUserId={user.id}
      />
    </div>
  );
}
