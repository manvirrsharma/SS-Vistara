import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { StatusBadge, PageHeader } from "@/components/StatusBadge";
import { Plus, Search, Phone, Mail } from "lucide-react";

export const dynamic = "force-dynamic";

interface ContactsPageProps {
  searchParams: Promise<{
    type?: string;
    query?: string;
  }>;
}

export default async function ContactsPage({ searchParams }: ContactsPageProps) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolved = await searchParams;
  const typeFilter = resolved.type || "ALL";
  const query = resolved.query || "";

  const whereClause: any = {};

  if (typeFilter !== "ALL") {
    whereClause.type = typeFilter;
  }

  if (query) {
    whereClause.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { phone: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
      { address: { contains: query, mode: "insensitive" } },
    ];
  }

  const [contacts, openLeads] = await Promise.all([
    prisma.contact.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: {
        assignedTo: { select: { name: true } },
        leads: { select: { id: true, stage: true } },
        _count: { select: { leads: true, dealsAsBuyer: true } },
      },
    }),
    prisma.lead.findMany({
      where: {
        stage: {
          in: [
            "NEW_LEAD",
            "QUALIFICATION",
            "CONTACTED",
            "SITE_VISIT_SCHEDULED",
            "SITE_VISIT_COMPLETED",
            "FOLLOW_UP_NEGOTIATION",
          ],
        },
      },
      take: 6,
      orderBy: { updatedAt: "desc" },
      include: {
        contact: true,
        assignedTo: { select: { name: true } },
        followUps: {
          where: { status: "PENDING" },
          orderBy: { dueDate: "asc" },
          take: 1,
        },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Contacts & Directory"
        subtitle="Prospective buyers, landowners, property owners, developers and active tenants"
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/leads/new"
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#111210] bg-white hover:bg-[#FAF9F5] border border-[#E7E5DE] rounded transition-colors"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5 text-[#4B4D46]" />
              New Lead
            </Link>
            <Link
              href="/contacts/new"
              className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded transition-colors"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Add Contact
            </Link>
          </div>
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
              placeholder="Search by contact name, phone, email or address..."
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded pl-8 pr-3 py-1.5 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <select
            name="type"
            defaultValue={typeFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Categories</option>
            <option value="BUYER">Buyers</option>
            <option value="LANDOWNER">Landowners</option>
            <option value="PROPERTY_OWNER">Property Owners</option>
            <option value="TENANT">Tenants</option>
            <option value="OTHER">Other Contacts</option>
          </select>

          <button
            type="submit"
            className="px-3 py-1.5 bg-[#F2F0EB] hover:bg-[#E7E5DE] text-xs font-medium rounded text-[#111210] transition cursor-pointer"
          >
            Apply
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Contact Directory Table (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-[#E7E5DE] rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Contact Name</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium">Phone & Email</th>
                  <th className="py-2.5 px-4 font-medium">Assigned Staff</th>
                  <th className="py-2.5 px-4 font-medium text-right">Inquiries & Deals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5DE]">
                {contacts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-[#4B4D46]">
                      No contacts found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  contacts.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-[#FAF9F5] transition-colors group cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <Link
                          href={`/contacts/${c.id}`}
                          className="font-medium text-[#111210] hover:text-[#405B48] flex items-center gap-1.5"
                        >
                          <span>{c.name}</span>
                        </Link>
                        {c.address && (
                          <div className="text-[11px] text-[#4B4D46] truncate max-w-[200px]">
                            {c.address}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <StatusBadge status={c.type} />
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        <div>{c.phone}</div>
                        {c.email && (
                          <div className="text-[11px] text-[#63655D]">{c.email}</div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        {c.assignedTo?.name || "Unassigned"}
                      </td>

                      <td className="py-3 px-4 text-right text-[#4B4D46] text-[11px]">
                        <span>{c._count.leads} inquiries</span>
                        <span className="mx-1">&bull;</span>
                        <span>{c._count.dealsAsBuyer} deals</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Active Open Leads List (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-[#E7E5DE] rounded">
          <div className="px-4 py-3 border-b border-[#E7E5DE]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Active Leads Pipeline
            </h3>
            <p className="text-[11px] text-[#4B4D46]">Recent inquiries awaiting follow-up</p>
          </div>

          {openLeads.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#4B4D46]">
              No active open leads in pipeline.
            </div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {openLeads.map((l) => (
                <Link
                  key={l.id}
                  href={`/leads/${l.id}`}
                  className="block px-4 py-2.5 hover:bg-[#FAF9F5] transition-colors text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#111210]">{l.contact.name}</span>
                    <StatusBadge status={l.stage} />
                  </div>
                  {l.notes && (
                    <div className="text-[11px] text-[#4B4D46] line-clamp-1 mt-0.5">
                      {l.notes}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[10px] text-[#63655D] mt-1">
                    <span>Assigned: {l.assignedTo?.name || "Unassigned"}</span>
                    {l.followUps[0] && (
                      <span className="text-[#986C2D]">
                        Due: {formatDate(l.followUps[0].dueDate)}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
