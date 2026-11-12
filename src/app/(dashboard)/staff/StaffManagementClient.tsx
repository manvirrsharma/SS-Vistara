"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, User, Building, IdCard, Phone, Mail, ChevronRight } from "lucide-react";
import { AddStaffModal } from "@/components/AddStaffModal";

export function StaffManagementClient({ staffMembers }: { staffMembers: any[] }) {
  const router = useRouter();
  const [showAddModal, setShowAddModal] = useState(false);

  const handleToggleStatus = async (user: any) => {
    const newStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    if (
      !confirm(
        `Are you sure you want to ${
          newStatus === "INACTIVE" ? "deactivate" : "activate"
        } account for ${user.name}? Historical records and activity will remain intact.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/staff/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to change status");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <div>
          <div className="text-sm font-bold text-slate-900">
            {staffMembers.length} Active Staff Accounts
          </div>
          <div className="text-xs text-slate-500">
            Manage personal records, employment details, bank data, and documents
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Staff Member (कर्मचारी जोडा)</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Employee ID & Name</th>
                <th className="py-2.5 px-4 font-semibold">Department & Designation</th>
                <th className="py-2.5 px-4 font-semibold">Contact (Phone & Email)</th>
                <th className="py-2.5 px-4 font-semibold">Type & Joining</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Assigned Work</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffMembers.map((staff) => (
                <tr key={staff.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <Link
                      href={`/staff/${staff.id}`}
                      className="font-bold text-slate-900 hover:text-blue-600 flex items-center gap-2"
                    >
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs flex-shrink-0">
                        {staff.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div>{staff.name}</div>
                        <div className="text-[10px] text-blue-600 font-semibold font-mono">
                          {staff.employeeProfile?.employeeId || "EMP-LEGACY"}
                        </div>
                      </div>
                    </Link>
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-800">
                      {staff.employeeProfile?.designation || staff.jobTitle || "Staff"}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {staff.employeeProfile?.department || "General Agency"}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="text-slate-800">{staff.phone || "-"}</div>
                    <div className="text-[11px] text-slate-400">{staff.email}</div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="text-slate-800">
                      {staff.employeeProfile?.employeeType || "Permanent"}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {staff.employeeProfile?.dateOfJoining
                        ? formatDate(staff.employeeProfile.dateOfJoining)
                        : formatDate(staff.createdAt)}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <StatusBadge status={staff.status} />
                  </td>

                  <td className="py-3 px-4 text-slate-500 text-[11px]">
                    <span className="font-semibold text-slate-700">{staff._count.assignedLeads}</span> leads &bull;{" "}
                    <span className="font-semibold text-slate-700">{staff._count.assignedDeals}</span> deals &bull;{" "}
                    <span className="font-semibold text-slate-700">{staff._count.assignedTasks}</span> tasks
                  </td>

                  <td className="py-3 px-4 text-right space-x-2">
                    <Link
                      href={`/staff/${staff.id}`}
                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                    >
                      Profile &bull; Activity
                    </Link>
                    <button
                      onClick={() => handleToggleStatus(staff)}
                      className="text-[11px] text-slate-400 hover:text-rose-600 transition cursor-pointer"
                    >
                      {staff.status === "ACTIVE" ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comprehensive 10-Step Add Staff Modal */}
      {showAddModal && (
        <AddStaffModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
