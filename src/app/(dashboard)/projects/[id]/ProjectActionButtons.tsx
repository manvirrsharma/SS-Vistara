"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Edit2, Trash2, Loader2 } from "lucide-react";

interface ProjectActionButtonsProps {
  project: {
    id: string;
    name: string;
    code: string;
  };
  canEdit: boolean;
  canDelete: boolean;
}

export function ProjectActionButtons({
  project,
  canEdit,
  canDelete,
}: ProjectActionButtonsProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (
      !confirm(
        `Are you sure you want to delete project master "${project.name}" (${project.code})? This action cannot be undone.`
      )
    ) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete project");
      }

      router.push("/projects");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete project");
      setDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {canEdit && (
        <Link
          href={`/projects/${project.id}/edit`}
          className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#4B4D46] hover:text-[#111210] bg-[#F2F0EB] hover:bg-[#E7E5DE] rounded transition"
        >
          <Edit2 className="w-3.5 h-3.5 mr-1" />
          Edit Project
        </Link>
      )}

      {canDelete && (
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#A5423B] hover:text-[#802D27] bg-[#FBF1F0] hover:bg-[#F6E1DF] rounded transition cursor-pointer disabled:opacity-50"
        >
          {deleting ? (
            <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5 mr-1" />
          )}
          Delete
        </button>
      )}
    </div>
  );
}
