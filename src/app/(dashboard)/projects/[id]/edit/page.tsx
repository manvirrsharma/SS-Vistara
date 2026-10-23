import { prisma } from "@/lib/prisma";
import { getCurrentUser, requirePermission } from "@/lib/auth";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/app/(dashboard)/projects/new/ProjectForm";

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  try {
    await requirePermission("projects", "edit");
  } catch {
    return (
      <div className="bg-white border border-[#E7E5DE] rounded p-8 text-center text-xs text-[#A5423B]">
        You do not have permission to edit project master records.
      </div>
    );
  }

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
  });

  if (!project) notFound();

  const staff = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const serializedProject = {
    ...project,
    priceMin: project.priceMin ? String(project.priceMin) : "",
    priceMax: project.priceMax ? String(project.priceMax) : "",
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center space-x-2.5 pb-4 border-b border-[#E7E5DE]">
        <Link
          href={`/projects/${project.id}`}
          className="p-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-medium text-[#111210]">
            Edit Project Master: {project.name}
          </h1>
          <p className="text-xs text-[#4B4D46]">
            Update developer details, pricing, RERA registration, and agency mandate status
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E7E5DE] rounded p-6">
        <ProjectForm
          initialData={serializedProject}
          staff={staff}
          currentUserId={user.id}
        />
      </div>
    </div>
  );
}
