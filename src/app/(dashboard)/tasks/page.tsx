import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { FollowUpsQueueClient } from "./FollowUpsQueueClient";

export const dynamic = "force-dynamic";

interface TasksPageProps {
  searchParams: Promise<{
    view?: string;
    status?: string;
    action?: string;
    projectId?: string;
    staffId?: string;
  }>;
}

export default async function TasksPage({ searchParams }: TasksPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolved = await searchParams;
  const isOwner = user.role === "OWNER" || user.role === "ADMIN" || user.role === "SUPER_ADMIN";

  const [followUps, staff, projects, leads] = await Promise.all([
    prisma.followUp.findMany({
      where: isOwner ? {} : { assignedToId: user.id },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      include: {
        assignedTo: { select: { id: true, name: true, role: true } },
        lead: {
          select: {
            id: true,
            contact: { select: { id: true, name: true, phone: true } },
            projectInterests: {
              include: { project: { select: { id: true, name: true, code: true } } },
              take: 1,
            },
            propertyInterests: {
              include: { property: { select: { id: true, name: true } } },
              take: 1,
            },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.lead.findMany({
      select: {
        id: true,
        contact: { select: { id: true, name: true, phone: true } },
        requirement: true,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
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
    <FollowUpsQueueClient
      followUps={serializedFollowUps}
      staff={staff}
      projects={projects}
      leads={leads}
      currentUser={{
        id: user.id,
        name: user.name,
        role: user.role,
      }}
      currentView={resolved.view || "all"}
      statusFilter={resolved.status || "ALL"}
      actionFilter={resolved.action || "ALL"}
    />
  );
}
