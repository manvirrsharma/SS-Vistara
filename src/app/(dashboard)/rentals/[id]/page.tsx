import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowLeft } from "lucide-react";
import { DocumentUploader } from "@/components/DocumentUploader";

export default async function RentalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const agreement = await prisma.rentalAgreement.findUnique({
    where: { id },
    include: {
      property: true,
      tenant: true,
      assignedTo: { select: { name: true } },
      documents: true,
      rentPayments: {
        orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }],
        include: {
          collections: {
            include: { collectedBy: { select: { name: true } } },
            orderBy: { paymentDate: "desc" },
          },
        },
      },
    },
  });

  if (!agreement) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-5 border-b border-[#E7E5DE]">
        <div className="flex items-start space-x-3">
          <Link
            href="/rentals"
            className="p-1.5 mt-0.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium text-[#111210] tracking-tight">
                {agreement.property.name} &bull; Tenancy Ledger
              </h1>
              <StatusBadge status={agreement.status} />
            </div>
            <p className="text-xs text-[#4B4D46] mt-0.5">
              Tenant: {agreement.tenant.name} ({agreement.tenant.phone}) &bull; Managed by {agreement.assignedTo?.name || "Staff"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Agreement Terms */}
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
              Lease Terms & Schedule
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Contract Monthly Rent</span>
                <span className="text-[#111210] font-medium tabular-nums text-sm">
                  {formatCurrency(Number(agreement.monthlyRent))}
                </span>
              </div>

              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Security Deposit</span>
                <span className="text-[#111210] font-medium tabular-nums text-sm">
                  {agreement.securityDeposit
                    ? formatCurrency(Number(agreement.securityDeposit))
                    : "-"}
                </span>
              </div>

              <div className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE]">
                <span className="text-[#63655D] block mb-1">Rent Due Day</span>
                <span className="text-[#111210] font-medium text-sm">
                  Day {agreement.rentDueDay} of month
                </span>
              </div>
            </div>

            <div className="pt-2 text-[#4B4D46]">
              Validity Period: <strong className="text-[#111210]">{formatDate(agreement.startDate)}</strong> to{" "}
              <strong className="text-[#111210]">{formatDate(agreement.endDate)}</strong>
            </div>

            {agreement.notes && (
              <p className="p-3 bg-[#FAF9F5] rounded border border-[#E7E5DE] text-[#4B4D46]">
                {agreement.notes}
              </p>
            )}
          </div>

          {/* Monthly Payment Obligations & Collections */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Monthly Collection Records & Balance Ledger
              </h3>
            </div>

            {agreement.rentPayments.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">
                No rent collections recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {agreement.rentPayments.map((p) => {
                  const totalPaid = p.collections.reduce((sum, c) => sum + Number(c.amountPaid), 0);
                  const balance = Math.max(0, Number(p.amountDue) - totalPaid);

                  return (
                    <div key={p.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between pb-1 border-b border-[#FAF9F5]">
                        <div>
                          <strong className="text-[#111210] font-medium">
                            Month {p.periodMonth} / {p.periodYear}
                          </strong>
                          <span className="text-[#4B4D46] ml-2">
                            Obligation: {formatCurrency(Number(p.amountDue))}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                            balance === 0
                              ? "bg-[#EDF2EC] text-[#2C4233] border-[#D0DEC4]"
                              : "bg-[#F9F4EB] text-[#86591C] border-[#E8D9BD]"
                          }`}
                        >
                          {balance === 0 ? "Paid in full" : `Outstanding: ${formatCurrency(balance)}`}
                        </span>
                      </div>

                      {p.collections.length > 0 && (
                        <div className="space-y-1 pt-1">
                          {p.collections.map((col) => (
                            <div
                              key={col.id}
                              className="flex items-center justify-between text-[11px] text-[#4B4D46] bg-[#FAF9F5] px-2.5 py-1.5 rounded border border-[#E7E5DE]"
                            >
                              <div>
                                <span className="font-medium text-[#405B48]">
                                  +{formatCurrency(Number(col.amountPaid))}
                                </span>{" "}
                                via {col.paymentMethod} {col.referenceNote ? `(${col.referenceNote})` : ""}
                              </div>
                              <div className="text-[10px] text-[#63655D]">
                                {formatDate(col.paymentDate)} &bull; Rec: {col.collectedBy?.name || "Staff"}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Lease Documents */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Lease Agreement PDF & Docs
            </h3>

            <DocumentUploader rentalAgreementId={agreement.id} />

            <div className="pt-2 border-t border-[#E7E5DE] space-y-2">
              {agreement.documents.length === 0 ? (
                <div className="py-4 text-center text-xs text-[#4B4D46]">
                  No lease documents uploaded.
                </div>
              ) : (
                agreement.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-2.5 rounded bg-[#FAF9F5] border border-[#E7E5DE] flex items-center justify-between text-xs"
                  >
                    <div className="overflow-hidden pr-2">
                      <div className="font-medium text-[#111210] truncate">{doc.title}</div>
                      <div className="text-[10px] text-[#63655D]">{formatDate(doc.createdAt)}</div>
                    </div>
                    <a
                      href={`/api/documents/${doc.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1 rounded border border-[#E7E5DE] bg-white text-[#405B48] text-[11px] font-medium"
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
