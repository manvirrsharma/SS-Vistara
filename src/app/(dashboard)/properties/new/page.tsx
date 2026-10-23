import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PropertyForm } from "./PropertyForm";

export default async function NewPropertyPage({
  searchParams,
}: {
  searchParams?: Promise<{ projectId?: string; type?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const resolvedParams = searchParams ? await searchParams : {};

  const [projects, buildings, contacts, staff] = await Promise.all([
    prisma.project.findMany({
      select: { id: true, name: true, code: true, status: true, propertyType: true },
      orderBy: { name: "asc" },
    }),
    prisma.property.findMany({
      where: { type: "BUILDING" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.contact.findMany({
      where: { type: { in: ["PROPERTY_OWNER", "LANDOWNER"] } },
      select: { id: true, name: true, phone: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center space-x-2.5 pb-4 border-b border-[#E7E5DE]">
        <Link
          href="/properties"
          className="p-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-medium text-[#111210]">
            New Property Record
          </h1>
          <p className="text-xs text-[#4B4D46]">
            Add a residential building, exclusive flat mandate, land parcel or managed rental unit
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E7E5DE] rounded p-6">
        <PropertyForm
          projects={projects}
          buildings={buildings}
          contacts={contacts}
          staff={staff}
          currentUserId={user.id}
          initialData={{
            projectId: resolvedParams.projectId || "",
            type: resolvedParams.type || "FLAT",
          }}
        />
      </div>
    </div>
  );
}
