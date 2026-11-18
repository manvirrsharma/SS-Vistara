import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { CallingWorkspaceClient } from "./CallingWorkspaceClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Calling Workspace | EstateCore",
  description: "Dedicated operational queue for manual calling, customer qualification, and follow-up logging",
};

export default async function CallingWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{
    leadId?: string;
    projectId?: string;
    callbackDue?: string;
    query?: string;
  }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // Permission check: role must have permission to view calls or leads
  if (!hasPermission(user.role, "calls", "view") && !hasPermission(user.role, "leads", "view")) {
    redirect("/dashboard");
  }

  const resolvedParams = await searchParams;
  const scope = getResourceScope(user.role, "leads", "view");

  const where: any = {};
  if (scope === "ASSIGNED_ONLY") {
    where.assignedToId = user.id;
  }

  // Fetch active projects for filter & qualification selection
  const projects = await prisma.project.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, code: true, locality: true, city: true },
    orderBy: { name: "asc" },
  });

  // Fetch assigned queue leads with contact info, recent calls, and pending callbacks
  const rawLeads = await prisma.lead.findMany({
    where,
    orderBy: [
      { nextFollowUpDate: "asc" },
      { updatedAt: "desc" },
    ],
    include: {
      contact: {
        select: {
          id: true,
          name: true,
          phone: true,
          alternatePhone: true,
          email: true,
          doNotCall: true,
          locality: true,
          city: true,
        },
      },
      assignedTo: { select: { id: true, name: true } },
      projectInterests: {
        include: {
          project: { select: { id: true, name: true, code: true } },
        },
      },
      callLogs: {
        orderBy: { callTime: "desc" },
        take: 5,
        include: {
          staff: { select: { id: true, name: true } },
        },
      },
      followUps: {
        where: { status: "PENDING" },
        orderBy: { dueDate: "asc" },
        take: 3,
      },
      stageHistory: {
        orderBy: { createdAt: "desc" },
        take: 3,
      },
      siteVisits: {
        orderBy: { scheduledDate: "desc" },
        take: 5,
        include: {
          property: { select: { id: true, name: true, locality: true } },
          staff: { select: { id: true, name: true } },
        },
      },
    },
  });

  // Format Decimal & Date fields for React serializability
  const leads = rawLeads.map((l) => ({
    ...l,
    budgetMin: l.budgetMin ? Number(l.budgetMin) : null,
    budgetMax: l.budgetMax ? Number(l.budgetMax) : null,
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
    lastContactDate: l.lastContactDate ? l.lastContactDate.toISOString() : null,
    nextFollowUpDate: l.nextFollowUpDate ? l.nextFollowUpDate.toISOString() : null,
    callLogs: l.callLogs.map((c) => ({
      ...c,
      callTime: c.callTime.toISOString(),
      createdAt: c.createdAt.toISOString(),
      nextFollowUp: c.nextFollowUp ? c.nextFollowUp.toISOString() : null,
    })),
    followUps: l.followUps.map((f) => ({
      ...f,
      dueDate: f.dueDate.toISOString(),
      completedAt: f.completedAt ? f.completedAt.toISOString() : null,
      createdAt: f.createdAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(),
    })),
    stageHistory: l.stageHistory.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    })),
    siteVisits: l.siteVisits.map((v) => ({
      ...v,
      scheduledDate: v.scheduledDate.toISOString(),
      createdAt: v.createdAt.toISOString(),
      updatedAt: v.updatedAt.toISOString(),
    })),
  }));

  // Fetch sales staff members for assignment
  const salesStaff = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, role: true, email: true },
    orderBy: { name: "asc" },
  });

  // Fetch active properties for site visits
  const properties = await prisma.property.findMany({
    where: { status: "AVAILABLE" },
    select: { id: true, name: true, locality: true, projectId: true },
    orderBy: { name: "asc" },
  });

  return (
    <CallingWorkspaceClient
      initialLeads={leads}
      projects={projects}
      properties={properties}
      salesStaff={salesStaff}
      currentUser={{
        id: user.id,
        name: user.name,
        role: user.role,
        email: user.email,
        jobTitle: user.jobTitle,
      }}
      initialSelectedLeadId={resolvedParams.leadId}
    />
  );
}
