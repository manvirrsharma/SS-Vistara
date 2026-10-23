import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PageHeader } from "@/components/StatusBadge";
import { Plus, Search } from "lucide-react";

export const dynamic = "force-dynamic";

interface PropertiesPageProps {
  searchParams: Promise<{
    type?: string;
    status?: string;
    projectId?: string;
    query?: string;
  }>;
}

export default async function PropertiesPage({ searchParams }: PropertiesPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolvedParams = await searchParams;
  const typeFilter = resolvedParams.type || "ALL";
  const statusFilter = resolvedParams.status || "ALL";
  const projectFilter = resolvedParams.projectId || "ALL";
  const query = resolvedParams.query || "";

  const whereClause: any = {};

  if (typeFilter !== "ALL") {
    whereClause.type = typeFilter;
  }

  if (statusFilter !== "ALL") {
    whereClause.status = statusFilter;
  }

  if (projectFilter !== "ALL") {
    whereClause.projectId = projectFilter;
  }

  if (query) {
    whereClause.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { unitNumber: { contains: query, mode: "insensitive" } },
      { locality: { contains: query, mode: "insensitive" } },
      { city: { contains: query, mode: "insensitive" } },
      { address: { contains: query, mode: "insensitive" } },
    ];
  }

  const [properties, projects] = await Promise.all([
    prisma.property.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: {
        project: { select: { id: true, name: true, code: true } },
        owner: { select: { name: true, phone: true } },
        assignedTo: { select: { name: true } },
        parentBuilding: { select: { id: true, name: true } },
        flats: { select: { id: true } },
      },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Properties & Listings"
        subtitle="Residential buildings, exclusive agency flat mandates, land parcels and managed rental units"
        actions={
          <Link
            href="/properties/new"
            className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded transition-colors"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Property
          </Link>
        }
      />

      {/* Filter / Search Bar */}
      <div className="bg-white border border-[#E7E5DE] rounded p-3 flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        <form className="flex-1 flex flex-wrap items-center gap-2" method="GET">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#4B4D46] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="query"
              defaultValue={query}
              placeholder="Filter by property reference, locality, city..."
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded pl-8 pr-3 py-1.5 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <select
            name="projectId"
            defaultValue={projectFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.code})
              </option>
            ))}
          </select>

          <select
            name="type"
            defaultValue={typeFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Property Types</option>
            <option value="BUILDING">Buildings</option>
            <option value="FLAT">Flats</option>
            <option value="LAND">Land Parcels</option>
            <option value="RENTAL_PROPERTY">Rental Units</option>
          </select>

          <select
            name="status"
            defaultValue={statusFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="BOOKED">Booked</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="SOLD">Sold</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <button
            type="submit"
            className="px-3 py-1.5 bg-[#F2F0EB] hover:bg-[#E7E5DE] text-xs font-medium rounded text-[#111210] transition cursor-pointer"
          >
            Apply
          </button>
        </form>
      </div>

      {/* Clean Compact Data Table */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Property Reference & Unit</th>
                <th className="py-2.5 px-4 font-medium">Project Master</th>
                <th className="py-2.5 px-4 font-medium">Type</th>
                <th className="py-2.5 px-4 font-medium">Location</th>
                <th className="py-2.5 px-4 font-medium text-right">Price / Rent</th>
                <th className="py-2.5 px-4 font-medium text-center">Status</th>
                <th className="py-2.5 px-4 font-medium">Assigned Staff</th>
                <th className="py-2.5 px-4 font-medium text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {properties.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-[#4B4D46]">
                    No property records match the current filter criteria.
                  </td>
                </tr>
              ) : (
                properties.map((prop) => (
                  <tr
                    key={prop.id}
                    className="hover:bg-[#FAF9F5] transition-colors group cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <Link
                        href={`/properties/${prop.id}`}
                        className="font-medium text-[#111210] hover:text-[#405B48] flex items-center gap-1.5"
                      >
                        <span>{prop.unitNumber ? `Unit ${prop.unitNumber}` : prop.name}</span>
                        {prop.unitNumber && (
                          <span className="text-[10px] text-[#63655D]">({prop.name})</span>
                        )}
                        {prop.exclusiveSellingActive && (
                          <span className="text-[10px] text-[#405B48] bg-[#EDF2EC] px-1.5 py-0.2 rounded font-normal">
                            Exclusive
                          </span>
                        )}
                      </Link>
                      {prop.parentBuilding && (
                        <div className="text-[11px] text-[#4B4D46]">
                          Building: {prop.parentBuilding.name}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46]">
                      {prop.project ? (
                        <Link
                          href={`/projects/${prop.project.id}`}
                          className="text-[#405B48] hover:underline font-medium flex items-center gap-1"
                        >
                          <span>{prop.project.name}</span>
                          <span className="text-[10px] font-mono text-[#63655D]">[{prop.project.code}]</span>
                        </Link>
                      ) : (
                        <span className="text-[#63655D] text-[11px]">Direct Listing</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46]">
                      {prop.type.replace("_", " ")}
                      {prop.type === "BUILDING" && (
                        <span className="text-[11px] text-[#63655D] block">
                          {prop.flats.length} flats registered
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46]">
                      {prop.locality}, {prop.city}
                    </td>

                    <td className="py-3 px-4 text-right tabular-nums font-medium text-[#111210]">
                      {prop.monthlyRent
                        ? `${formatCurrency(Number(prop.monthlyRent))}/mo`
                        : prop.askingPrice
                        ? formatCurrency(Number(prop.askingPrice))
                        : "On request"}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <StatusBadge status={prop.status} />
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46]">
                      {prop.assignedTo?.name || "Unassigned"}
                    </td>

                    <td className="py-3 px-4 text-right text-[11px] text-[#63655D]">
                      {formatDate(prop.updatedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
