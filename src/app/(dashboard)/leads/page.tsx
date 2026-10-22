import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { LeadsClient } from "./LeadsClient";

export const dynamic = "force-dynamic";

interface LeadsPageProps {
  searchParams: Promise<{
    stage?: string;
    source?: string;
    assignedToId?: string;
    propertyId?: string;
    query?: string;
  }>;
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolved = await searchParams;
  const isOwner = user.role === "OWNER";

  const [rawLeads, rawStaff, rawProperties] = await Promise.all([
    prisma.lead.findMany({
      where: isOwner ? {} : { assignedToId: user.id },
      orderBy: { updatedAt: "desc" },
      include: {
        contact: { select: { id: true, name: true, phone: true, email: true } },
        assignedTo: { select: { id: true, name: true } },
        propertyInterests: {
          include: {
            property: { select: { id: true, name: true, askingPrice: true } },
          },
        },
        followUps: {
          where: { status: "PENDING" },
          orderBy: { dueDate: "asc" },
          take: 1,
        },
        siteVisits: {
          orderBy: { scheduledDate: "desc" },
          take: 1,
        },
      },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.property.findMany({
      where: { status: { in: ["AVAILABLE", "ON_HOLD", "BOOKED"] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Convert all Prisma Decimal instances and Date objects to plain JSON serializable primitives
  const leads = rawLeads.map((lead) => ({
    ...lead,
    budgetMin: lead.budgetMin ? Number(lead.budgetMin) : null,
    budgetMax: lead.budgetMax ? Number(lead.budgetMax) : null,
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
    lastContactDate: lead.lastContactDate ? lead.lastContactDate.toISOString() : null,
    propertyInterests: lead.propertyInterests.map((pi) => ({
      ...pi,
      createdAt: pi.createdAt.toISOString(),
      property: {
        ...pi.property,
        askingPrice: pi.property.askingPrice ? Number(pi.property.askingPrice) : null,
      },
    })),
    followUps: lead.followUps.map((f) => ({
      ...f,
      dueDate: f.dueDate.toISOString(),
      completedAt: f.completedAt ? f.completedAt.toISOString() : null,
      createdAt: f.createdAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(),
    })),
    siteVisits: lead.siteVisits.map((v) => ({
      ...v,
      scheduledDate: v.scheduledDate.toISOString(),
      createdAt: v.createdAt.toISOString(),
      updatedAt: v.updatedAt.toISOString(),
    })),
  }));

  const staff = rawStaff;
  const properties = rawProperties;

  return (
    <LeadsClient
      leads={leads}
      staff={staff}
      properties={properties}
      currentUserId={user.id}
      isOwner={isOwner}
      initialFilters={{
        stage: resolved.stage || "ALL",
        source: resolved.source || "ALL",
        assignedToId: resolved.assignedToId || "ALL",
        propertyId: resolved.propertyId || "ALL",
        query: resolved.query || "",
      }}
    />
  );
}
