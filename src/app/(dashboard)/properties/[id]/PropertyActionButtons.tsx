"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";

export function PropertyActionButtons({
  property,
  canDelete,
}: {
  property: any;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete property record "${property.name}"?`)) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/properties/${property.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete property");

      router.push("/properties");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error deleting property");
      setDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {canDelete && (
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center px-3 py-1.5 rounded border border-[#EFC5C2] bg-[#FBF1F0] hover:bg-[#F8E3E1] text-[#A5423B] text-xs font-medium transition cursor-pointer"
        >
          {deleting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
          ) : (
            <Trash2 className="w-3.5 h-3.5 mr-1" />
          )}
          <span>Delete Record</span>
        </button>
      )}
    </div>
  );
}
