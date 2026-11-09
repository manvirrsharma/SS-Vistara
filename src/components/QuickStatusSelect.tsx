"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

interface QuickStatusSelectProps {
  propertyId: string;
  initialStatus: string;
  canEdit?: boolean;
}

export function QuickStatusSelect({
  propertyId,
  initialStatus,
  canEdit = true,
}: QuickStatusSelectProps) {
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStatus = e.target.value;
    if (newStatus === status) return;

    setStatus(newStatus);
    setLoading(true);

    try {
      const res = await fetch(`/api/properties/${propertyId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update status");
      }
    } catch (err: any) {
      alert(err.message || "Failed to update status");
      setStatus(initialStatus);
    } finally {
      setLoading(false);
    }
  };

  const getBadgeStyle = (st: string) => {
    switch (st) {
      case "AVAILABLE":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 focus:border-emerald-500";
      case "SOLD":
        return "bg-purple-50 text-purple-700 border-purple-200 focus:border-purple-500";
      case "BOOKED":
        return "bg-blue-50 text-blue-700 border-blue-200 focus:border-blue-500";
      case "ON_HOLD":
        return "bg-amber-50 text-amber-700 border-amber-200 focus:border-amber-500";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200 focus:border-slate-500";
    }
  };

  if (!canEdit) {
    return (
      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${getBadgeStyle(status)}`}>
        {status}
      </span>
    );
  }

  return (
    <div className="relative inline-flex items-center">
      <select
        value={status}
        disabled={loading}
        onChange={handleChange}
        className={`text-[11px] font-semibold px-2 py-1 pr-5 rounded-lg border appearance-none cursor-pointer transition focus:outline-none ${getBadgeStyle(
          status
        )} ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
      >
        <option value="AVAILABLE" className="bg-white text-emerald-700 font-medium">
          Available
        </option>
        <option value="SOLD" className="bg-white text-purple-700 font-medium">
          Sold
        </option>
        <option value="BOOKED" className="bg-white text-blue-700 font-medium">
          Booked
        </option>
        <option value="ON_HOLD" className="bg-white text-amber-700 font-medium">
          On Hold
        </option>
        <option value="INACTIVE" className="bg-white text-slate-700 font-medium">
          Inactive
        </option>
      </select>
      {loading ? (
        <Loader2 className="w-3 h-3 animate-spin text-slate-400 absolute right-1.5 pointer-events-none" />
      ) : (
        <span className="text-[10px] text-slate-400 absolute right-1.5 pointer-events-none">▼</span>
      )}
    </div>
  );
}

