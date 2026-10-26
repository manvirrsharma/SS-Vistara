import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowLeft, Building2, MapPin, Plus, ExternalLink, AlertTriangle, Layers, Phone, Mail } from "lucide-react";
import { ProjectActionButtons } from "./ProjectActionButtons";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (!hasPermission(user.role, "projects", "view")) {
    return (
      <div className="bg-white border border-[#E7E5DE] rounded p-8 text-center text-xs text-[#A5423B]">
        You do not have permission to view project details.
      </div>
    );
  }

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      units: {
        orderBy: [{ floorNumber: "asc" }, { unitNumber: "asc" }],
        include: {
          assignedTo: { select: { name: true } },
          deals: { where: { status: { in: ["BOOKED", "CLOSED"] } } },
        },
      },
      leadInterests: {
        include: {
          lead: {
            include: {
              contact: { select: { id: true, name: true, phone: true } },
              assignedTo: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!project) notFound();

  const canEdit = hasPermission(user.role, "projects", "edit");
  const canDelete = hasPermission(user.role, "projects", "delete");
  const canCreateUnit = hasPermission(user.role, "properties", "create");

  const totalUnits = project.units.length;
  const availableUnits = project.units.filter((u) => u.status === "AVAILABLE").length;
  const bookedUnits = project.units.filter((u) => u.status === "BOOKED").length;
  const soldUnits = project.units.filter((u) => u.status === "SOLD").length;

  return (
    <div className="space-y-6">
      {/* On-Hold or Closed Project Operational Warning Banner */}
      {project.status !== "ACTIVE" && (
        <div className="p-3.5 bg-[#FEF6E7] border border-[#FBE0B2] rounded flex items-start gap-2.5 text-xs text-[#8C5E14]">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#B26B00]" />
          <div>
            <div className="font-medium">
              Project Status Warning: This project is currently marked as {project.status.replace("_", " ")}.
            </div>
            <div className="text-[11px] mt-0.5">
              Units under on-hold or closed projects cannot be allocated to new customer bookings until the developer agreement is reactivated.
            </div>
          </div>
        </div>
      )}

      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-5 border-b border-[#E7E5DE]">
        <div className="flex items-start space-x-3">
          <Link
            href="/projects"
            className="p-1.5 mt-0.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium text-[#111210] tracking-tight">
                {project.name}
              </h1>
              <span className="font-mono text-xs bg-[#F2F0EB] text-[#4B4D46] px-1.5 py-0.5 rounded border border-[#E7E5DE]">
                {project.code}
              </span>
              <span
                className={`inline-block px-2 py-0.5 text-[10px] font-medium rounded border ${
                  project.status === "ACTIVE"
                    ? "bg-[#EDF2EC] text-[#2C4233] border-[#D0DEC4]"
                    : project.status === "ON_HOLD"
                    ? "bg-[#FEF6E7] text-[#8C5E14] border-[#FBE0B2]"
                    : "bg-[#F2F0EB] text-[#4B4D46] border-[#E7E5DE]"
                }`}
              >
                {project.status.replace("_", " ")}
              </span>
            </div>
            <p className="text-xs text-[#4B4D46] mt-0.5 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#63655D]" />
              <span>{project.address}, {project.locality}, {project.city}, {project.state} {project.pincode ? `(${project.pincode})` : ""}</span>
            </p>
          </div>
        </div>

        <ProjectActionButtons
          project={{ id: project.id, name: project.name, code: project.code }}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      </div>

      {/* Main Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Specifications, Units Matrix */}
        <div className="lg:col-span-8 space-y-6">
          {/* Overview Specs */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
              Project Information & Developer Credentials
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[#63655D] block mb-0.5">Developer / Promoter</span>
                <span className="text-[#111210] font-medium">{project.builderName || "Direct Developer"}</span>
                {project.builderPhone && <span className="text-[11px] text-[#63655D] block">{project.builderPhone}</span>}
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">MahaRERA Number</span>
                <span className="text-[#111210] font-mono font-medium">{project.reraNumber || "Not Applicable / Awaited"}</span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Possession Status</span>
                <span className="text-[#111210] font-medium">{project.possessionStatus || "Ongoing"}</span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Price Range</span>
                <span className="text-[#111210] font-medium tabular-nums">
                  {project.priceMin || project.priceMax ? (
                    <>
                      {project.priceMin ? formatCurrency(Number(project.priceMin)) : "₹0"}
                      {" - "}
                      {project.priceMax ? formatCurrency(Number(project.priceMax)) : "Above"}
                    </>
                  ) : (
                    "Price on request"
                  )}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Assigned Agency Manager</span>
                <span className="text-[#111210]">{project.assignedTo?.name || "Unassigned"}</span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Site Representative</span>
                <span className="text-[#111210]">{project.projectContact || "None listed"}</span>
                {project.contactPhone && <span className="text-[11px] text-[#63655D] block">{project.contactPhone}</span>}
              </div>
            </div>

            {/* Configurations & Amenities */}
            <div className="pt-3 border-t border-[#E7E5DE] space-y-2.5">
              <div>
                <span className="text-[11px] text-[#63655D] block mb-1">Available Configurations</span>
                <div className="flex flex-wrap gap-1.5">
                  {project.configurations.length > 0 ? (
                    project.configurations.map((cfg) => (
                      <span key={cfg} className="px-2 py-0.5 text-xs bg-[#FAF9F5] border border-[#E7E5DE] rounded text-[#111210]">
                        {cfg}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#63655D]">No specific configurations recorded</span>
                  )}
                </div>
              </div>

              <div>
                <span className="text-[11px] text-[#63655D] block mb-1">Project Amenities</span>
                <div className="flex flex-wrap gap-1.5">
                  {project.amenities.length > 0 ? (
                    project.amenities.map((am) => (
                      <span key={am} className="px-2 py-0.5 text-xs bg-[#EDF2EC] text-[#2C4233] rounded">
                        {am}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#63655D]">No amenities specified</span>
                  )}
                </div>
              </div>
            </div>

            {/* Links and Brochure */}
            {(project.brochureUrl || project.mapLocation || project.facebookUrl || project.instagramUrl || project.googleReviewsUrl) && (
              <div className="pt-3 border-t border-[#E7E5DE] flex flex-wrap gap-3 text-xs">
                {project.brochureUrl && (
                  <a
                    href={project.brochureUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#405B48] hover:text-[#2C4233] underline"
                  >
                    <span>View Project Brochure</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {project.mapLocation && (
                  <a
                    href={project.mapLocation}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#405B48] hover:text-[#2C4233] underline"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {project.facebookUrl && (
                  <a
                    href={project.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#405B48] hover:text-[#2C4233] underline"
                  >
                    <span>Facebook</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {project.instagramUrl && (
                  <a
                    href={project.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#405B48] hover:text-[#2C4233] underline"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {project.googleReviewsUrl && (
                  <a
                    href={project.googleReviewsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#986C2D] hover:text-[#7d561e] underline"
                  >
                    <span>Google Reviews</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Unit Inventory Table */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E7E5DE]">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
                  Unit Inventory ({totalUnits} Units)
                </h2>
                <div className="text-[11px] text-[#63655D] mt-0.5">
                  {availableUnits} Available &bull; {bookedUnits} Booked &bull; {soldUnits} Sold
                </div>
              </div>

              {canCreateUnit && (
                <Link
                  href={`/properties/new?projectId=${project.id}&type=${project.propertyType}`}
                  className="inline-flex items-center px-2.5 py-1 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded transition"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add Unit to Project
                </Link>
              )}
            </div>

            {totalUnits === 0 ? (
              <div className="py-8 text-center text-xs text-[#63655D]">
                No units have been linked to this project yet. Click &quot;Add Unit to Project&quot; above to create flat inventory.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF9F5] text-[#4B4D46] border-b border-[#E7E5DE]">
                    <tr>
                      <th className="py-2 px-3 font-medium">Unit / Reference</th>
                      <th className="py-2 px-3 font-medium text-center">Floor</th>
                      <th className="py-2 px-3 font-medium">Type / Area</th>
                      <th className="py-2 px-3 font-medium text-right">Asking Price</th>
                      <th className="py-2 px-3 font-medium text-center">Status</th>
                      <th className="py-2 px-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E5DE]">
                    {project.units.map((unit) => (
                      <tr key={unit.id} className="hover:bg-[#FAF9F5] transition">
                        <td className="py-2.5 px-3">
                          <Link href={`/properties/${unit.id}`} className="font-medium text-[#111210] hover:text-[#405B48]">
                            {unit.unitNumber ? `Unit ${unit.unitNumber}` : unit.name}
                          </Link>
                          {unit.exclusiveSellingActive && (
                            <span className="ml-1.5 inline-block text-[10px] text-[#405B48] bg-[#EDF2EC] px-1 py-0.2 rounded font-medium border border-[#D0DEC4]">
                              Exclusive
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center tabular-nums text-[#4B4D46]">
                          {unit.floorNumber !== null ? `${unit.floorNumber}` : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-[#4B4D46]">
                          <div>{unit.type.replace("_", " ")}</div>
                          {unit.area && <span className="text-[11px] text-[#63655D]">{Number(unit.area)} {unit.areaUnit}</span>}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-medium text-[#111210]">
                          {unit.askingPrice ? formatCurrency(Number(unit.askingPrice)) : "On Request"}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <StatusBadge status={unit.status} />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <Link
                            href={`/properties/${unit.id}`}
                            className="text-[#405B48] hover:text-[#2C4233] text-[11px] font-medium"
                          >
                            View &rarr;
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): Interested Buyers, Internal Notes */}
        <div className="lg:col-span-4 space-y-6">
          {/* Interested Leads Summary */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
              Interested Buyers ({project.leadInterests.length})
            </h2>

            {project.leadInterests.length === 0 ? (
              <p className="text-xs text-[#63655D]">
                No buyers have selected interest in this project yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {project.leadInterests.map((interest) => (
                  <div key={interest.id} className="py-2.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/leads/${interest.lead.id}`}
                      className="text-xs font-medium text-[#111210] hover:text-[#405B48] block"
                    >
                      {interest.lead.contact.name}
                    </Link>
                    <div className="text-[11px] text-[#63655D] flex items-center justify-between mt-0.5">
                      <span>{interest.lead.contact.phone}</span>
                      <span>Assigned: {interest.lead.assignedTo?.name || "Unassigned"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Internal Notes / Agreement Terms */}
          {project.notes && (
            <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-2 text-xs">
              <h2 className="font-semibold uppercase tracking-wider text-[#4B4D46] text-[11px]">
                Agency Mandate Remarks
              </h2>
              <p className="text-[#4B4D46] whitespace-pre-wrap">{project.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
