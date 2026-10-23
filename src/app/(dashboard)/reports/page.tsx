import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { PageHeader } from "@/components/StatusBadge";
import { Download } from "lucide-react";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { OperationalReportsClient } from "./OperationalReportsClient";

export default async function ReportsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // Check view permission for operational reports
  if (!hasPermission(user.role, "operational_reports", "view")) {
    return (
      <div className="p-8 text-center bg-white border border-[#E7E5DE] rounded">
        <h3 className="text-sm font-medium text-[#111210]">Access Denied</h3>
        <p className="text-xs text-[#4B4D46] mt-1">
          Your role ({user.role}) does not have permission to access operational reporting.
        </p>
      </div>
    );
  }

  const scope = getResourceScope(user.role, "operational_reports", "view");
  const canExport = hasPermission(user.role, "export", "export");

  // Fetch projects and staff for filter controls
  const [projects, staffUsers] = await Promise.all([
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    scope === "ALL"
      ? prisma.user.findMany({
          where: {
            status: "ACTIVE",
            role: { in: ["CALLING_EXECUTIVE", "SALES_PERSON", "SALES_MANAGER", "ADMIN", "SUPER_ADMIN", "STAFF"] },
          },
          select: { id: true, name: true, role: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operational & Performance Reporting"
        subtitle="Funnel conversions, lead qualification, follow-ups due, site visits, project booking velocity and staff workload"
        actions={
          canExport ? (
            <div className="flex items-center gap-2">
              <a
                href="/api/reports/export-csv?type=summary"
                download
                className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-[#111210] bg-white hover:bg-[#FAF9F5] border border-[#E7E5DE] rounded transition-colors"
              >
                <Download className="w-3.5 h-3.5 mr-1.5 text-[#4B4D46]" />
                Export Summary (CSV)
              </a>
              <a
                href="/api/reports/export-csv?type=expenses"
                download
                className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-[#111210] bg-white hover:bg-[#FAF9F5] border border-[#E7E5DE] rounded transition-colors"
              >
                <Download className="w-3.5 h-3.5 mr-1.5 text-[#4B4D46]" />
                Export Expenses (CSV)
              </a>
            </div>
          ) : undefined
        }
      />

      <OperationalReportsClient
        currentUser={user}
        userScope={scope}
        projects={projects}
        staffUsers={staffUsers}
      />
    </div>
  );
}
