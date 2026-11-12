import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getResourceScope } from "@/lib/permissions";
import { SiteVisitsClient } from "./SiteVisitsClient";
import { SiteVisitStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

interface SiteVisitsPageProps {
  searchParams: Promise<{
    status?: string;
    propertyId?: string;
    staffId?: string;
    projectId?: string;
    dateRange?: string;
  }>;
}

export default async function SiteVisitsPage({ searchParams }: SiteVisitsPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolved = await searchParams;
  const statusFilter = resolved.status || "ALL";
  const propertyFilter = resolved.propertyId || "ALL";
  const staffFilter = resolved.staffId || "ALL";
  const projectFilter = resolved.projectId || "ALL";

  const scope = getResourceScope(user.role, "site_visits", "view");
  const where: any = {};

  if (scope === "ASSIGNED_ONLY") {
    where.staffId = user.id;
  } else if (staffFilter !== "ALL") {
    where.staffId = staffFilter;
  }

  if (statusFilter !== "ALL") {
    where.status = statusFilter as SiteVisitStatus;
  }

  if (propertyFilter !== "ALL") {
    where.propertyId = propertyFilter;
  }

  if (projectFilter !== "ALL") {
    where.property = {
      projectId: projectFilter,
    };
  }

  const [visits, staff, properties, projects, leads] = await Promise.all([
    prisma.siteVisit.findMany({
      where,
      orderBy: { scheduledDate: "desc" },
      include: {
        lead: {
          select: {
            id: true,
            contact: { select: { id: true, name: true, phone: true } },
          },
        },
        property: {
          select: {
            id: true,
            name: true,
            address: true,
            locality: true,
            type: true,
            project: { select: { id: true, name: true, code: true } },
          },
        },
        staff: { select: { id: true, name: true } },
      },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, role: true, email: true },
      orderBy: { name: "asc" },
    }),
    prisma.property.findMany({
      where: { status: { in: ["AVAILABLE", "ON_HOLD", "BOOKED"] } },
      select: { id: true, name: true, locality: true, type: true, projectId: true },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.lead.findMany({
      select: {
        id: true,
        requirement: true,
        contact: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const serializedVisits = visits.map((v) => ({
    ...v,
    scheduledDate: v.scheduledDate.toISOString(),
    createdAt: v.createdAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
  }));

  const isOwner = user.role === "OWNER" || user.role === "ADMIN" || user.role === "SUPER_ADMIN";

  return (
    <SiteVisitsClient
      initialVisits={serializedVisits}
      staff={staff}
      properties={properties}
      projects={projects}
      leads={leads}
      currentUser={{
        id: user.id,
        name: user.name,
        role: user.role,
        email: user.email,
      }}
      isOwner={isOwner}
      statusFilter={statusFilter}
      propertyFilter={propertyFilter}
      staffFilter={staffFilter}
      projectFilter={projectFilter}
    />
  );
}
