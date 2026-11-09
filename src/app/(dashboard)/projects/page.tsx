import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PageHeader } from "@/components/StatusBadge";
import { Plus, Search, Building2, MapPin, Layers } from "lucide-react";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

interface ProjectsPageProps {
  searchParams: Promise<{
    status?: string;
    query?: string;
  }>;
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (!hasPermission(user.role, "projects", "view")) {
    return (
      <div className="bg-white border border-[#E7E5DE] rounded p-8 text-center text-xs text-[#A5423B]">
        You do not have permission to view project master records.
      </div>
    );
  }

  const resolvedParams = await searchParams;
  const statusFilter = resolvedParams.status || "ALL";
  const query = resolvedParams.query || "";

  const whereClause: any = {};
  if (statusFilter !== "ALL") {
    whereClause.status = statusFilter;
  }
  if (query) {
    whereClause.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { code: { contains: query, mode: "insensitive" } },
      { locality: { contains: query, mode: "insensitive" } },
      { city: { contains: query, mode: "insensitive" } },
      { builderName: { contains: query, mode: "insensitive" } },
    ];
  }

  const projects = await prisma.project.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    include: {
      assignedTo: { select: { name: true } },
      units: { select: { id: true, status: true, askingPrice: true } },
      leadInterests: { select: { id: true } },
    },
  });

  const canCreate = hasPermission(user.role, "projects", "create");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Master"
        subtitle="Third-party residential developments, exclusive tower mandates, builder partnerships and unit inventory"
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/properties"
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg shadow-sm transition-all"
            >
              <Layers className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
              Unified Inventory Hub
            </Link>
            {canCreate ? (
              <Link
                href="/projects/new"
                className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shadow-blue-600/20 transition-all"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add Project
              </Link>
            ) : null}
          </div>
        }
      />

      {/* Filter / Search Bar */}
      <div className="bg-white border border-[#E7E5DE] rounded p-3 flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        <form className="flex-1 flex flex-wrap items-center gap-2" method="GET">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-[#4B4D46] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="query"
              defaultValue={query}
              placeholder="Search by project name, project code, builder, locality..."
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded pl-8 pr-3 py-1.5 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <select
            name="status"
            defaultValue={statusFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Project Statuses</option>
            <option value="ACTIVE">Active Projects</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="CLOSED">Closed Projects</option>
          </select>

          <button
            type="submit"
            className="px-3 py-1.5 bg-[#F2F0EB] hover:bg-[#E7E5DE] text-xs font-medium rounded text-[#111210] transition cursor-pointer"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Projects Table */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Project Name & Code</th>
                <th className="py-2.5 px-4 font-medium">Builder / Promoter</th>
                <th className="py-2.5 px-4 font-medium">Location</th>
                <th className="py-2.5 px-4 font-medium text-center">Configurations</th>
                <th className="py-2.5 px-4 font-medium text-center">Units (Avail / Total)</th>
                <th className="py-2.5 px-4 font-medium text-right">Price Range</th>
                <th className="py-2.5 px-4 font-medium text-center">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-[#4B4D46]">
                    No project master records found matching the query.
                  </td>
                </tr>
              ) : (
                projects.map((prj) => {
                  const totalUnits = prj.units.length;
                  const availableUnits = prj.units.filter((u) => u.status === "AVAILABLE").length;

                  return (
                    <tr
                      key={prj.id}
                      className="hover:bg-[#FAF9F5] transition-colors group"
                    >
                      <td className="py-3 px-4">
                        <Link href={`/projects/${prj.id}`} className="font-medium text-[#111210] hover:text-[#405B48] flex items-center gap-1.5">
                          <span>{prj.name}</span>
                        </Link>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[10px] bg-[#F2F0EB] text-[#4B4D46] px-1 py-0.2 rounded border border-[#E7E5DE]">
                            {prj.code}
                          </span>
                          {prj.reraNumber && (
                            <span className="text-[10px] text-[#63655D]">RERA: {prj.reraNumber}</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        <div className="text-[#111210] font-medium">{prj.builderName || "Direct Developer"}</div>
                        {prj.builderPhone && <div className="text-[11px] text-[#63655D]">{prj.builderPhone}</div>}
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        <div className="flex items-center text-[#111210]">
                          <MapPin className="w-3 h-3 mr-1 text-[#63655D]" />
                          <span>{prj.locality}, {prj.city}</span>
                        </div>
                        <div className="text-[11px] text-[#63655D]">{prj.state}</div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {prj.configurations.length > 0 ? (
                          <div className="flex flex-wrap justify-center gap-1">
                            {prj.configurations.map((cfg) => (
                              <span key={cfg} className="px-1.5 py-0.2 text-[10px] bg-[#FAF9F5] border border-[#E7E5DE] rounded text-[#4B4D46]">
                                {cfg}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[#63655D]">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center tabular-nums">
                        <span className="font-medium text-[#405B48]">{availableUnits}</span>
                        <span className="text-[#63655D]"> / {totalUnits}</span>
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums text-[#111210]">
                        {prj.priceMin || prj.priceMax ? (
                          <div>
                            {prj.priceMin ? formatCurrency(Number(prj.priceMin)) : "0"}
                            {" - "}
                            {prj.priceMax ? formatCurrency(Number(prj.priceMax)) : "Above"}
                          </div>
                        ) : (
                          <span className="text-[#63655D]">Price on request</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] font-medium rounded border ${
                            prj.status === "ACTIVE"
                              ? "bg-[#EDF2EC] text-[#2C4233] border-[#D0DEC4]"
                              : prj.status === "ON_HOLD"
                              ? "bg-[#FEF6E7] text-[#8C5E14] border-[#FBE0B2]"
                              : "bg-[#F2F0EB] text-[#4B4D46] border-[#E7E5DE]"
                          }`}
                        >
                          {prj.status.replace("_", " ")}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/projects/${prj.id}`}
                          className="px-2.5 py-1 text-[11px] font-medium text-[#405B48] hover:text-[#2C4233] hover:bg-[#EDF2EC] rounded transition"
                        >
                          View Details &rarr;
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
