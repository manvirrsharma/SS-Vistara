import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/StatusBadge";
import { StaffManagementClient } from "./StaffManagementClient";

export default async function StaffPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role !== "OWNER") {
    redirect("/dashboard");
  }

  const staffMembers = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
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
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Directory & Team Access"
        subtitle="Manage authorized staff login credentials, portfolio assignments and account status"
      />

      <StaffManagementClient staffMembers={serializedStaffMembers} />
    </div>
  );
}
