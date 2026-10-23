import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowLeft, Plus } from "lucide-react";
import { PropertyActionButtons } from "./PropertyActionButtons";
import { DocumentUploader } from "@/components/DocumentUploader";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      project: true,
      owner: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      parentBuilding: true,
      flats: {
        include: {
          deals: { where: { status: { in: ["BOOKED", "CLOSED"] } } },
        },
      },
      documents: {
        include: { uploadedBy: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
      deals: {
        include: {
          buyer: true,
          assignedTo: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!property) notFound();

  const isOwner = user.role === "OWNER";

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-5 border-b border-[#E7E5DE]">
        <div className="flex items-start space-x-3">
          <Link
            href="/properties"
            className="p-1.5 mt-0.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium text-[#111210] tracking-tight">
                {property.name}
              </h1>
              <StatusBadge status={property.status} />
              {property.exclusiveSellingActive && (
                <span className="text-[10px] text-[#405B48] bg-[#EDF2EC] px-1.5 py-0.2 rounded font-medium border border-[#D0DEC4]">
                  Exclusive Mandate
                </span>
              )}
            </div>
            <p className="text-xs text-[#4B4D46] mt-0.5">
              {property.address}, {property.locality}, {property.city}, {property.state}
            </p>
          </div>
        </div>

        <PropertyActionButtons
          property={{ id: property.id, name: property.name }}
          canDelete={isOwner}
        />
      </div>

      {/* Main Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Specifications & Linked Flats (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Overview Specs */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
              Property Information
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[#63655D] block mb-0.5">Property Type</span>
                <span className="text-[#111210] font-medium">
                  {property.type.replace("_", " ")}
                </span>
                {property.unitNumber && (
                  <span className="text-[11px] text-[#405B48] block font-medium">
                    Unit {property.unitNumber} {property.floorNumber !== null ? `(Floor ${property.floorNumber})` : ""}
                  </span>
                )}
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Project Association</span>
                {property.project ? (
                  <Link
                    href={`/projects/${property.project.id}`}
                    className="text-[#405B48] hover:underline font-medium block"
                  >
                    {property.project.name} ({property.project.code})
                  </Link>
                ) : (
                  <span className="text-[#111210] font-medium">Independent Property</span>
                )}
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Area Size</span>
                <span className="text-[#111210] font-medium">
                  {property.area ? `${property.area} ${property.areaUnit}` : "-"}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">
                  {property.monthlyRent ? "Monthly Rent" : "Asking Price"}
                </span>
                <span className="text-[#111210] font-medium tabular-nums text-sm">
                  {property.monthlyRent
                    ? `${formatCurrency(Number(property.monthlyRent))}/mo`
                    : property.askingPrice
                    ? formatCurrency(Number(property.askingPrice))
                    : "On Request"}
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Registered Owner</span>
                <span className="text-[#111210]">
                  {property.owner?.name || "Not specified"} ({property.owner?.phone || "-"})
                </span>
              </div>

              <div>
                <span className="text-[#63655D] block mb-0.5">Assigned Staff</span>
                <span className="text-[#111210]">
                  {property.assignedTo?.name || "Unassigned"}
                </span>
              </div>
            </div>

            {property.exclusiveSellingActive && (
              <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded text-xs text-[#111210] flex items-center justify-between">
                <span>Exclusive Agency Mandate Validity:</span>
                <span className="font-medium">
                  {formatDate(property.exclusiveAgreementStart)} &mdash; {formatDate(property.exclusiveAgreementEnd)}
                </span>
              </div>
            )}

            {property.description && (
              <div className="pt-3 border-t border-[#E7E5DE]">
                <span className="text-[11px] font-medium text-[#4B4D46] block mb-1">
                  Operational Description & Notes
                </span>
                <p className="text-xs text-[#111210] leading-relaxed bg-[#FAF9F5] p-3 rounded border border-[#E7E5DE]">
                  {property.description}
                </p>
              </div>
            )}
          </div>

          {/* Linked flats for a building */}
          {property.type === "BUILDING" && (
            <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
              <div className="px-5 py-3 border-b border-[#E7E5DE] flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                  Building Flat Inventory ({property.flats.length})
                </h3>
                <Link
                  href="/properties/new"
                  className="inline-flex items-center text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Add Flat
                </Link>
              </div>

              {property.flats.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#4B4D46]">
                  No individual flats added to this building yet.
                </div>
              ) : (
                <div className="divide-y divide-[#E7E5DE]">
                  {property.flats.map((flat) => (
                    <div
                      key={flat.id}
                      className="px-5 py-2.5 flex items-center justify-between hover:bg-[#FAF9F5] text-xs"
                    >
                      <Link
                        href={`/properties/${flat.id}`}
                        className="font-medium text-[#111210] hover:text-[#405B48]"
                      >
                        {flat.name}
                      </Link>
                      <div className="flex items-center gap-4">
                        <span className="tabular-nums text-[#4B4D46]">
                          {formatCurrency(Number(flat.askingPrice))}
                        </span>
                        <StatusBadge status={flat.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Associated Deals */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Associated Inquiries & Deals ({property.deals.length})
              </h3>
            </div>

            {property.deals.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No deals or active transactions for this property.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {property.deals.map((deal) => (
                  <Link
                    key={deal.id}
                    href={`/deals/${deal.id}`}
                    className="px-5 py-3 flex items-center justify-between hover:bg-[#FAF9F5] text-xs"
                  >
                    <div>
                      <span className="font-medium text-[#111210]">{deal.buyer.name}</span>
                      <span className="text-[#4B4D46] ml-2">({deal.buyer.phone})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums font-medium text-[#111210]">
                        {deal.agreedPrice
                          ? formatCurrency(Number(deal.agreedPrice))
                          : formatCurrency(Number(deal.askingPrice))}
                      </span>
                      <StatusBadge status={deal.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Private Documents (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Property Documents
            </h3>
            <p className="text-xs text-[#4B4D46]">
              Upload signed exclusive agreements, 7/12 extracts or clearance PDFs.
            </p>

            <DocumentUploader propertyId={property.id} />

            <div className="pt-2 border-t border-[#E7E5DE] space-y-2">
              {property.documents.length === 0 ? (
                <div className="py-4 text-center text-xs text-[#4B4D46]">
                  No files attached yet.
                </div>
              ) : (
                property.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-2.5 rounded bg-[#FAF9F5] border border-[#E7E5DE] flex items-center justify-between text-xs"
                  >
                    <div className="overflow-hidden pr-2">
                      <div className="font-medium text-[#111210] truncate">{doc.title}</div>
                      <div className="text-[10px] text-[#63655D]">
                        {(doc.fileSize / 1024).toFixed(0)} KB &bull; {formatDate(doc.createdAt)}
                      </div>
                    </div>
                    <a
                      href={`/api/documents/${doc.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1 rounded border border-[#E7E5DE] bg-white text-[#405B48] hover:bg-[#FAF9F5] text-[11px] font-medium"
                    >
                      Download
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
