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
      <div className="flex items-center space-x-2.5 pb-4 border-b border-slate-200">
        <Link
          href="/properties"
          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Add Real Estate Inventory
          </h1>
          <p className="text-xs text-slate-500">
            Create multi-floor buildings with automated flats per floor, or add individual apartments & plots
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <PropertyForm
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
