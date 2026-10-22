"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus } from "lucide-react";

export function StaffManagementClient({ staffMembers }: { staffMembers: any[] }) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("Staff@123456");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [role, setRole] = useState("STAFF");

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          phone,
          jobTitle,
          role,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create staff account");

      setShowModal(false);
      setName("");
      setEmail("");
      setPhone("");
      setJobTitle("");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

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
      <div className="flex justify-end">
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] text-xs font-medium transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          <span>Add Staff Account</span>
        </button>
      </div>

      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Name & Designation</th>
                <th className="py-2.5 px-4 font-medium">Email / Login</th>
                <th className="py-2.5 px-4 font-medium">Phone</th>
                <th className="py-2.5 px-4 font-medium">Role</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium">Assigned Work</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {staffMembers.map((staff) => (
                <tr key={staff.id} className="hover:bg-[#FAF9F5] transition-colors">
                  <td className="py-3 px-4">
                    <Link
                      href={`/staff/${staff.id}`}
                      className="font-medium text-[#111210] hover:text-[#405B48]"
                    >
                      {staff.name}
                    </Link>
                    <div className="text-[11px] text-[#4B4D46]">
                      {staff.jobTitle || "Agency Staff"}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-[#4B4D46]">{staff.email}</td>
                  <td className="py-3 px-4 text-[#4B4D46]">{staff.phone || "-"}</td>
                  <td className="py-3 px-4">
                    <span className="text-[11px] font-medium text-[#111210] bg-[#F2F0EB] px-2 py-0.5 rounded border border-[#E7E5DE]">
                      {staff.role}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <StatusBadge status={staff.status} />
                  </td>

                  <td className="py-3 px-4 text-[#4B4D46] text-[11px]">
                    {staff._count.assignedLeads} leads &bull; {staff._count.assignedDeals} deals &bull; {staff._count.assignedTasks} tasks
                  </td>

                  <td className="py-3 px-4 text-right space-x-2">
                    <Link
                      href={`/staff/${staff.id}`}
                      className="text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
                    >
                      Activity
                    </Link>
                    <button
                      onClick={() => handleToggleStatus(staff)}
                      className="text-[11px] text-[#4B4D46] hover:text-[#A5423B] transition cursor-pointer"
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

      {/* Add Staff Account Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E5DE] rounded max-w-md w-full p-5 space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">Add Staff Member</h3>

            <form onSubmit={handleCreateStaff} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Patil"
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">
                    Email (Login ID) *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@agency.com"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">
                    Initial Password *
                  </label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98000 00000"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Job Title</label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Sales Executive"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">Role Permission</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                >
                  <option value="STAFF">Staff (Assigned properties, leads, tasks)</option>
                  <option value="OWNER">Owner / Principal (Full agency access)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7E5DE]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] text-[#4B4D46] hover:bg-[#FAF9F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] font-medium cursor-pointer"
                >
                  {loading ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
