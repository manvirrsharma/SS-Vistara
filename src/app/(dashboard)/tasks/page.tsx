import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { PageHeader } from "@/components/StatusBadge";
import { FollowUpsQueueClient } from "./FollowUpsQueueClient";

export const dynamic = "force-dynamic";

interface TasksPageProps {
  searchParams: Promise<{
    view?: string;
    status?: string;
    action?: string;
  }>;
}

export default async function TasksPage({ searchParams }: TasksPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolved = await searchParams;
  const isOwner = user.role === "OWNER";

  const [followUps, staff] = await Promise.all([
    prisma.followUp.findMany({
      where: isOwner ? {} : { assignedToId: user.id },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      include: {
        assignedTo: { select: { id: true, name: true } },
        lead: {
          select: {
            id: true,
            contact: { select: { id: true, name: true, phone: true } },
            propertyInterests: {
              include: { property: { select: { name: true } } },
              take: 1,
            },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true },
    }),
  ]);

  const serializedFollowUps = followUps.map((f) => ({
    ...f,
    dueDate: f.dueDate.toISOString(),
    completedAt: f.completedAt ? f.completedAt.toISOString() : null,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Follow-ups & Daily Tasks"
        subtitle="Manage client callback reminders, physical site visits, landowner discussions and collection tasks"
      />

      <FollowUpsQueueClient
        followUps={serializedFollowUps}
        staff={staff}
        currentUser={user}
        currentView={resolved.view || "all"}
        statusFilter={resolved.status || "ALL"}
        actionFilter={resolved.action || "ALL"}
      />
    </div>
  );
}
