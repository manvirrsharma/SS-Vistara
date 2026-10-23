import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PageHeader } from "@/components/StatusBadge";
import { RecordRentModal } from "./RecordRentModal";

export default async function RentalsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [agreements, rentalProperties, tenants, staff] = await Promise.all([
    prisma.rentalAgreement.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        property: true,
        tenant: true,
        assignedTo: { select: { name: true } },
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
    }),
    prisma.property.findMany({
      where: { type: { in: ["RENTAL_PROPERTY", "FLAT"] } },
      select: { id: true, name: true, monthlyRent: true },
    }),
    prisma.contact.findMany({
      where: { type: "TENANT" },
      select: { id: true, name: true, phone: true },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true },
    }),
  ]);

  // Serialize Decimal & Date fields for Client Component compatibility
  const serializedAgreements = agreements.map((a) => ({
    ...a,
    monthlyRent: a.monthlyRent ? Number(a.monthlyRent) : 0,
    securityDeposit: a.securityDeposit ? Number(a.securityDeposit) : null,
    startDate: a.startDate.toISOString(),
    endDate: a.endDate.toISOString(),
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
    property: a.property
      ? {
          ...a.property,
          area: a.property.area ? Number(a.property.area) : null,
          askingPrice: a.property.askingPrice ? Number(a.property.askingPrice) : null,
          monthlyRent: a.property.monthlyRent ? Number(a.property.monthlyRent) : null,
          createdAt: a.property.createdAt.toISOString(),
          updatedAt: a.property.updatedAt.toISOString(),
          exclusiveAgreementStart: a.property.exclusiveAgreementStart
            ? a.property.exclusiveAgreementStart.toISOString()
            : null,
          exclusiveAgreementEnd: a.property.exclusiveAgreementEnd
            ? a.property.exclusiveAgreementEnd.toISOString()
            : null,
        }
      : a.property,
    tenant: a.tenant
      ? {
          ...a.tenant,
          createdAt: a.tenant.createdAt.toISOString(),
          updatedAt: a.tenant.updatedAt.toISOString(),
        }
      : a.tenant,
    rentPayments: a.rentPayments.map((p) => ({
      ...p,
      amountDue: Number(p.amountDue),
      dueDate: p.dueDate.toISOString(),
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      collections: p.collections.map((c) => ({
        ...c,
        amountPaid: Number(c.amountPaid),
        paymentDate: c.paymentDate.toISOString(),
        createdAt: c.createdAt.toISOString(),
      })),
    })),
  }));

  const serializedProperties = rentalProperties.map((p) => ({
    ...p,
    monthlyRent: p.monthlyRent ? Number(p.monthlyRent) : null,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Rental Management & Collections"
        subtitle="Active tenancy agreements, monthly obligations, partial payments and rent recovery"
        actions={
          <RecordRentModal
            agreements={serializedAgreements}
            properties={serializedProperties}
            tenants={tenants}
            staff={staff}
            currentUserId={user.id}
            currentMonth={currentMonth}
            currentYear={currentYear}
          />
        }
      />

      {/* Tenancy Agreements Table */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Rental Property</th>
                <th className="py-2.5 px-4 font-medium">Tenant</th>
                <th className="py-2.5 px-4 font-medium text-right">Monthly Rent</th>
                <th className="py-2.5 px-4 font-medium text-right">Collected (Current)</th>
                <th className="py-2.5 px-4 font-medium text-right">Outstanding</th>
                <th className="py-2.5 px-4 font-medium text-center">Lease Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Lease Expiry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {agreements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#4B4D46]">
                    No active rental agreements registered.
                  </td>
                </tr>
              ) : (
                agreements.map((agreement) => {
                  const currentPeriod = agreement.rentPayments.find(
                    (p) => p.periodMonth === currentMonth && p.periodYear === currentYear
                  );
                  const collectedCurrent = currentPeriod
                    ? currentPeriod.collections.reduce((sum, c) => sum + Number(c.amountPaid), 0)
                    : 0;
                  const dueAmount = currentPeriod
                    ? Number(currentPeriod.amountDue)
                    : Number(agreement.monthlyRent);
                  const balanceOutstanding = Math.max(0, dueAmount - collectedCurrent);

                  return (
                    <tr
                      key={agreement.id}
                      className="hover:bg-[#FAF9F5] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-medium text-[#111210]">
                        <Link
                          href={`/rentals/${agreement.id}`}
                          className="hover:text-[#405B48]"
                        >
                          {agreement.property.name}
                        </Link>
                        <div className="text-[11px] text-[#4B4D46]">
                          Due day {agreement.rentDueDay} of month
                        </div>
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        <div className="text-[#111210] font-medium">{agreement.tenant.name}</div>
                        <div className="text-[11px] text-[#63655D]">{agreement.tenant.phone}</div>
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums font-medium text-[#111210]">
                        {formatCurrency(Number(agreement.monthlyRent))}
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums text-[#405B48] font-medium">
                        {formatCurrency(collectedCurrent)}
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums">
                        <span
                          className={
                            balanceOutstanding > 0
                              ? "text-[#986C2D] font-medium"
                              : "text-[#4B4D46]"
                          }
                        >
                          {formatCurrency(balanceOutstanding)}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <StatusBadge status={agreement.status} />
                      </td>

                      <td className="py-3 px-4 text-right text-[11px] text-[#4B4D46]">
                        {formatDate(agreement.endDate)}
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
