import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LeadCaptureForm } from "./LeadCaptureForm";

export default async function NewLeadPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [staff, rawProperties, contacts] = await Promise.all([
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.property.findMany({
      where: { status: { in: ["AVAILABLE", "ON_HOLD"] } },
      select: { id: true, name: true, askingPrice: true, type: true, locality: true },
      orderBy: { name: "asc" },
    }),
    prisma.contact.findMany({
      select: { id: true, name: true, phone: true, email: true, type: true },
      orderBy: { name: "asc" },
      take: 100,
    }),
  ]);

  const properties = rawProperties.map((p) => ({
    ...p,
    askingPrice: p.askingPrice ? Number(p.askingPrice) : null,
  }));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center space-x-3 pb-4 border-b border-[#E7E5DE]">
        <Link
          href="/leads"
          className="p-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-medium text-[#111210] tracking-tight">
            Capture New Lead
          </h1>
          <p className="text-xs text-[#4B4D46]">
            Record buyer inquiry, source attribution, property interest and schedule the first follow-up.
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E7E5DE] rounded p-6 sm:p-7">
        <LeadCaptureForm
          staff={staff}
          properties={properties}
          existingContacts={contacts}
          currentUserId={user.id}
          isOwner={user.role === "OWNER"}
        />
      </div>
    </div>
  );
}
