import { prisma } from "@/lib/prisma";
import { getCurrentUser, requirePermission } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "./ProjectForm";
import { redirect } from "next/navigation";

export default async function NewProjectPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  try {
    await requirePermission("projects", "create");
  } catch {
    return (
      <div className="bg-white border border-[#E7E5DE] rounded p-8 text-center text-xs text-[#A5423B]">
        You do not have permission to create project master records.
      </div>
    );
  }

  const staff = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center space-x-2.5 pb-4 border-b border-[#E7E5DE]">
        <Link
          href="/projects"
          className="p-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-medium text-[#111210]">
            New Project Master
          </h1>
          <p className="text-xs text-[#4B4D46]">
            Register a third-party developer project, residential tower, or commercial development
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E7E5DE] rounded p-6">
        <ProjectForm staff={staff} currentUserId={user.id} />
      </div>
    </div>
  );
}
