import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { SiteVisitsClient } from "./SiteVisitsClient";
import { SiteVisitStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

interface SiteVisitsPageProps {
  searchParams: Promise<{
    status?: string;
    propertyId?: string;
    staffId?: string;
  }>;
}

export default async function SiteVisitsPage({ searchParams }: SiteVisitsPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolved = await searchParams;
  const statusFilter = resolved.status || "ALL";
  const propertyFilter = resolved.propertyId || "ALL";
  const staffFilter = resolved.staffId || "ALL";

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

  const [visits, staff, properties] = await Promise.all([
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
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.property.findMany({
      where: { status: { in: ["AVAILABLE", "ON_HOLD", "BOOKED"] } },
      select: { id: true, name: true, locality: true, type: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedVisits = visits.map((v) => ({
    ...v,
    scheduledDate: v.scheduledDate.toISOString(),
    createdAt: v.createdAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
  }));

  return (
    <SiteVisitsClient
      initialVisits={serializedVisits}
      staff={staff}
      properties={properties}
      currentUser={user}
      statusFilter={statusFilter}
      propertyFilter={propertyFilter}
    />
  );
}
