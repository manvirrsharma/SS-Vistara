import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { ClientReviewDetailsClient } from "./ClientReviewDetailsClient";

export const dynamic = "force-dynamic";

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      leads: {
        include: {
          assignedTo: { select: { id: true, name: true } },
          propertyInterests: {
            include: { property: { select: { id: true, name: true, locality: true, askingPrice: true } } },
          },
          siteVisits: {
            include: {
              property: { select: { id: true, name: true, locality: true } },
              staff: { select: { name: true } },
            },
            orderBy: { scheduledDate: "desc" },
          },
          callLogs: {
            include: { staff: { select: { name: true } } },
            orderBy: { callTime: "desc" },
          },
          followUps: {
            orderBy: { dueDate: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      dealsAsBuyer: {
        include: {
          property: true,
          assignedTo: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      ownedProperties: true,
      tasks: {
        include: { assignedTo: { select: { name: true } } },
        orderBy: { dueDate: "asc" },
      },
    },
  });

  if (!contact) notFound();

  const [projects, properties, staffList] = await Promise.all([
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
    }),
    prisma.property.findMany({
      where: { status: { in: ["AVAILABLE", "ON_HOLD", "BOOKED"] } },
      select: { id: true, name: true, askingPrice: true, type: true },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, role: true },
    }),
  ]);

  const serializedContact = {
    ...contact,
    createdAt: contact.createdAt.toISOString(),
    updatedAt: contact.updatedAt.toISOString(),
    leads: contact.leads.map((l) => ({
      ...l,
      budgetMin: l.budgetMin ? Number(l.budgetMin) : null,
      budgetMax: l.budgetMax ? Number(l.budgetMax) : null,
      createdAt: l.createdAt.toISOString(),
      updatedAt: l.updatedAt.toISOString(),
      lastContactDate: l.lastContactDate ? l.lastContactDate.toISOString() : null,
      nextFollowUpDate: l.nextFollowUpDate ? l.nextFollowUpDate.toISOString() : null,
      siteVisits: l.siteVisits.map((v) => ({
        ...v,
        scheduledDate: v.scheduledDate.toISOString(),
      })),
      callLogs: l.callLogs.map((c) => ({
        ...c,
        callTime: c.callTime.toISOString(),
      })),
      followUps: l.followUps.map((f) => ({
        ...f,
        dueDate: f.dueDate.toISOString(),
      })),
    })),
  };

  return (
    <ClientReviewDetailsClient
      contact={serializedContact}
      currentUser={user}
      projects={projects}
      staffList={staffList}
      properties={properties.map((p) => ({
        ...p,
        askingPrice: p.askingPrice ? Number(p.askingPrice) : null,
      }))}
    />
  );
}
