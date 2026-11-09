import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/StatusBadge";
import { QuickStatusSelect } from "@/components/QuickStatusSelect";
import { hasPermission } from "@/lib/permissions";
import {
  Plus,
  Search,
  Building2,
  Home,
  Layers,
  Sparkles,
  ChevronRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface PropertiesPageProps {
  searchParams: Promise<{
    tab?: string; // "all" | "buildings" | "standalone"
    status?: string;
    query?: string;
  }>;
}

export default async function PropertiesPage({ searchParams }: PropertiesPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const canEdit = hasPermission(user.role, "properties", "edit");
  const canCreate = hasPermission(user.role, "properties", "create");

  const resolvedParams = await searchParams;
  const currentTab = resolvedParams.tab || "all";
  const statusFilter = resolvedParams.status || "ALL";
  const query = resolvedParams.query || "";

  // Query ONLY parent properties:
  // parentBuildingId MUST BE NULL (so child flats are excluded here and only shown on the building's detail page)
  const propertyWhere: any = {
    parentBuildingId: null,
  };

  if (currentTab === "buildings") {
    propertyWhere.type = "BUILDING";
  } else if (currentTab === "standalone") {
    propertyWhere.type = { not: "BUILDING" };
  }

  if (statusFilter !== "ALL") {
    propertyWhere.status = statusFilter;
  }

  if (query) {
    const qMatches = [
      { name: { contains: query, mode: "insensitive" } },
      { locality: { contains: query, mode: "insensitive" } },
      { city: { contains: query, mode: "insensitive" } },
      { address: { contains: query, mode: "insensitive" } },
    ];
    propertyWhere.OR = qMatches;
  }

  const [
    properties,
    totalParentCount,
    totalBuildingsCount,
    totalStandaloneCount,
    totalAvailableFlatsCount,
    totalSoldFlatsCount,
  ] = await Promise.all([
    // Active parent properties
    prisma.property.findMany({
      where: propertyWhere,
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { name: true, phone: true } },
        assignedTo: { select: { name: true } },
        flats: {
          select: { id: true, status: true, askingPrice: true, unitNumber: true, floorNumber: true },
        },
      },
    }),
    // Count stats
    prisma.property.count({ where: { parentBuildingId: null } }),
    prisma.property.count({ where: { type: "BUILDING", parentBuildingId: null } }),
    prisma.property.count({ where: { type: { not: "BUILDING" }, parentBuildingId: null } }),
    prisma.property.count({ where: { type: "FLAT", status: "AVAILABLE" } }),
    prisma.property.count({ where: { type: "FLAT", status: "SOLD" } }),
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Real Estate Inventory"
        subtitle="Manage residential buildings, towers, and independent properties. Click on any building to manage its floors and flats."
        actions={
          <div className="flex items-center gap-2">
            {canCreate && (
              <Link
                href="/properties/new"
                className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Add Property / Building
              </Link>
            )}
          </div>
        }
      />

      {/* KPI Highlight Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Parent Properties</div>
            <div className="text-xl font-bold text-slate-800 tabular-nums">{totalParentCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <Layers className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-blue-600 font-medium">Multi-Floor Buildings</div>
            <div className="text-xl font-bold text-blue-600 tabular-nums">{totalBuildingsCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
            <Building2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-emerald-600 font-medium">Available Flats</div>
            <div className="text-xl font-bold text-emerald-600 tabular-nums">{totalAvailableFlatsCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Sparkles className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-purple-600 font-medium">Sold Flats</div>
            <div className="text-xl font-bold text-purple-600 tabular-nums">{totalSoldFlatsCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
            <Building2 className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center justify-between border-b border-slate-200 gap-2 overflow-x-auto pb-px">
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/properties?tab=all"
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 -mb-px ${
              currentTab === "all"
                ? "border-blue-600 text-blue-600 bg-white shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Properties</span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                currentTab === "all" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"
              }`}
            >
              {totalParentCount}
            </span>
          </Link>

          <Link
            href="/properties?tab=buildings"
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 -mb-px ${
              currentTab === "buildings"
                ? "border-blue-600 text-blue-600 bg-white shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Buildings & Towers</span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                currentTab === "buildings" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"
              }`}
            >
              {totalBuildingsCount}
            </span>
          </Link>

          <Link
            href="/properties?tab=standalone"
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 -mb-px ${
              currentTab === "standalone"
                ? "border-blue-600 text-blue-600 bg-white shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Independent & Plots</span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                currentTab === "standalone" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"
              }`}
            >
              {totalStandaloneCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        <form className="flex-1 flex flex-wrap items-center gap-2" method="GET">
          <input type="hidden" name="tab" value={currentTab} />
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="query"
              defaultValue={query}
              placeholder="Search property name, building, locality, or city..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <select
            name="status"
            defaultValue={statusFilter}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 transition"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="SOLD">Sold</option>
            <option value="BOOKED">Booked</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <button
            type="submit"
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-xs font-semibold rounded-lg text-slate-700 transition cursor-pointer"
          >
            Filter
          </button>

          {(query || statusFilter !== "ALL") && (
            <Link
              href={`/properties?tab=${currentTab}`}
              className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 transition"
            >
              Reset
            </Link>
          )}
        </form>
      </div>

      {/* Parent Properties Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Property Name / Building</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-center">Flats / Units Summary</th>
                <th className="py-3 px-4 text-right">Price / Value</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4">Assigned Staff</th>
                <th className="py-3 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {properties.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                    No parent properties found matching your criteria.
                  </td>
                </tr>
              ) : (
                properties.map((prop) => {
                  const isBuilding = prop.type === "BUILDING";
                  const totalFlats = prop.flats.length;
                  const availableFlats = prop.flats.filter((f) => f.status === "AVAILABLE").length;
                  const soldFlats = prop.flats.filter((f) => f.status === "SOLD").length;
                  const bookedFlats = prop.flats.filter((f) => f.status === "BOOKED").length;

                  return (
                    <tr
                      key={prop.id}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <Link
                          href={`/properties/${prop.id}`}
                          className="font-semibold text-slate-900 group-hover:text-blue-600 flex items-center gap-1.5"
                        >
                          {isBuilding ? (
                            <Building2 className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Home className="w-4 h-4 text-slate-400" />
                          )}
                          <span>{prop.name}</span>
                          {prop.exclusiveSellingActive && (
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded font-medium">
                              Exclusive
                            </span>
                          )}
                        </Link>
                        <div className="text-[10px] text-slate-400 mt-0.5">{prop.address}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-600">
                        <span className="font-medium">{prop.type.replace("_", " ")}</span>
                      </td>

                      <td className="py-3 px-4 text-slate-600">
                        {prop.locality}, {prop.city}
                      </td>

                      {/* Flats / Units Breakdown */}
                      <td className="py-3 px-4 text-center">
                        {isBuilding ? (
                          <Link
                            href={`/properties/${prop.id}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition"
                          >
                            <span>{totalFlats} Flats</span>
                            <span className="text-slate-300">|</span>
                            <span className="text-emerald-700 font-medium">{availableFlats} Avail</span>
                            <span className="text-purple-700 font-medium">{soldFlats} Sold</span>
                          </Link>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Single Unit</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-800">
                        {prop.monthlyRent
                          ? `${formatCurrency(Number(prop.monthlyRent))}/mo`
                          : prop.askingPrice
                          ? formatCurrency(Number(prop.askingPrice))
                          : isBuilding
                          ? `${availableFlats} of ${totalFlats} avail`
                          : "On request"}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <QuickStatusSelect
                          propertyId={prop.id}
                          initialStatus={prop.status}
                          canEdit={canEdit}
                        />
                      </td>

                      <td className="py-3 px-4 text-slate-600">
                        {prop.assignedTo?.name || "Unassigned"}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/properties/${prop.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 rounded-lg transition"
                        >
                          <span>{isBuilding ? "View Flats" : "View"}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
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
