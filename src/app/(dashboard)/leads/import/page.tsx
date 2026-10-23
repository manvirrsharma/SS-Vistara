import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { LeadImportWorkspaceClient } from "./LeadImportWorkspaceClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Import Leads | EstateCore",
  description: "Upload, map, validate, and assign lead spreadsheets with duplicate detection",
};

export default async function LeadImportPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // Permission gate
  if (!hasPermission(user.role, "import", "create")) {
    redirect("/leads");
  }

  // Fetch active projects and eligible staff members for mapping & distribution
  const [projects, rawStaff, pastBatches] = await Promise.all([
    prisma.project.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: {
        status: "ACTIVE",
        role: {
          in: [
            "CALLING_EXECUTIVE",
            "SALES_PERSON",
            "SALES_MANAGER",
            "ADMIN",
            "SUPER_ADMIN",
            "OWNER",
            "STAFF",
          ],
        },
      },
      select: {
        id: true,
        name: true,
        role: true,
        _count: {
          select: { assignedLeads: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.importBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        importedBy: { select: { id: true, name: true } },
        _count: { select: { errors: true } },
      },
    }),
  ]);

  const staff = rawStaff.map((s) => ({
    id: s.id,
    name: s.name,
    role: s.role,
    assignedCount: s._count.assignedLeads,
  }));

  const serializedBatches = pastBatches.map((b) => ({
    id: b.id,
    fileName: b.fileName,
    fileSize: b.fileSize,
    totalRows: b.totalRows,
    successCount: b.successCount,
    duplicateCount: b.duplicateCount,
    errorCount: b.errorCount,
    status: b.status,
    assignmentRule: b.assignmentRule,
    importedByName: b.importedBy?.name || "System",
    createdAt: b.createdAt.toISOString(),
  }));

  return (
    <LeadImportWorkspaceClient
      projects={projects}
      staff={staff}
      pastBatches={serializedBatches}
      currentUserRole={user.role}
    />
  );
}
