import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/StatusBadge";
import { hasPermission } from "@/lib/permissions";
import { StaffManagementClient } from "./StaffManagementClient";

export default async function StaffPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (!hasPermission(user.role, "staff", "view")) {
    redirect("/dashboard");
  }

  const staffMembers = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      employeeProfile: true,
      _count: {
        select: {
          assignedLeads: true,
          assignedDeals: true,
          assignedTasks: true,
          assignedProperties: true,
        },
      },
    },
  });

  const serializedStaffMembers = staffMembers.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
    employeeProfile: m.employeeProfile
      ? {
          ...m.employeeProfile,
          dob: m.employeeProfile.dob?.toISOString() || null,
          dateOfJoining: m.employeeProfile.dateOfJoining?.toISOString() || null,
          exitDate: m.employeeProfile.exitDate?.toISOString() || null,
          createdAt: m.employeeProfile.createdAt.toISOString(),
          updatedAt: m.employeeProfile.updatedAt.toISOString(),
          monthlySalary: m.employeeProfile.monthlySalary ? Number(m.employeeProfile.monthlySalary) : null,
        }
      : null,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & Team"
        subtitle="Manage team members, roles, contact details, and account access"
      />

      <StaffManagementClient staffMembers={serializedStaffMembers} />
    </div>
  );
}
