"use client";

import { useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  CheckCircle,
  XCircle,
  Edit2,
  Save,
  X,
  AlertCircle,
  Lock,
  ChevronDown,
} from "lucide-react";
import { Role } from "@prisma/client";

interface StaffItem {
  id: string;
  name: string;
  email: string;
  role: string;
  jobTitle: string | null;
  employeeProfile: {
    employeeId: string | null;
    designation: string | null;
    department: string | null;
  } | null;
}

interface Props {
  initialStaff: StaffItem[];
  matrix: Record<string, any>;
  canManageRoles: boolean;
  currentUserId: string;
}

const ROLE_DESCRIPTIONS: Record<string, { label: string; desc: string; badge: string }> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    desc: "Unrestricted access across all agency properties, leads, financials, team management and integrations.",
    badge: "bg-purple-100 text-purple-800 border-purple-200",
  },
  ADMIN: {
    label: "Agency Admin",
    desc: "Full management access to operational leads, staff assignments, properties, documents, and reports.",
    badge: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  OWNER: {
    label: "Agency Owner",
    desc: "Primary administrator with comprehensive managerial and financial oversight.",
    badge: "bg-slate-900 text-white border-slate-900",
  },
  SALES_MANAGER: {
    label: "Sales Manager",
    desc: "Oversees team leads, assigns buyers, creates inventory, and reviews team operational pipeline.",
    badge: "bg-blue-100 text-blue-800 border-blue-200",
  },
  SALES_PERSON: {
    label: "Sales Closer / Executive",
    desc: "Manages assigned leads, site visits, buyer negotiation, and booking deals directly.",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  CALLING_EXECUTIVE: {
    label: "Calling Executive / Telecaller",
    desc: "Focused on incoming/outgoing lead calls, dialer workspace, call logging, and follow-ups.",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
  },
  ACCOUNTS_REPORTING: {
    label: "Accounts & Reporting",
    desc: "Read-only financial access, expense approvals, CSV export, and sales revenue analytics.",
    badge: "bg-teal-100 text-teal-800 border-teal-200",
  },
  STAFF: {
    label: "General Staff",
    desc: "Standard access scoped to assigned leads and tasks.",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

const RESOURCE_LABELS: Record<string, string> = {
  leads: "Sales Leads & Funnel",
  properties: "Properties & Inventory",
  projects: "Projects",
  calls: "Calling Workspace",
  site_visits: "Site Visits",
  deals: "Deals & Bookings",
  tasks: "Tasks & Reminders",
  expenses: "Expenses & Approvals",
  attendance: "Staff Attendance & Leaves",
  financial_reports: "Financial Reports",
  operational_reports: "Operational Reports",
  staff: "Staff Management",
  integrations: "Integrations & API",
};

export function RolesPermissionMatrixClient({
  initialStaff,
  matrix,
  canManageRoles,
  currentUserId,
}: Props) {
  const [staffList, setStaffList] = useState<StaffItem[]>(initialStaff);
  const [selectedRoleForMatrix, setSelectedRoleForMatrix] = useState<string>("SALES_PERSON");
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [selectedNewRole, setSelectedNewRole] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const startEdit = (staff: StaffItem) => {
    setEditingStaffId(staff.id);
    setSelectedNewRole(staff.role);
    setStatusMessage(null);
  };

  const cancelEdit = () => {
    setEditingStaffId(null);
    setSelectedNewRole("");
  };

  const saveRole = async (staffId: string) => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/staff/roles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: staffId,
          newRole: selectedNewRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update role");

      setStaffList((prev) =>
        prev.map((s) => (s.id === staffId ? { ...s, role: data.user.role } : s))
      );
      setStatusMessage({ type: "success", text: data.message });
      setEditingStaffId(null);
    } catch (err: any) {
      setStatusMessage({ type: "error", text: err.message || "Failed to save role." });
    } finally {
      setSaving(false);
    }
  };

  const currentRoleMatrix = matrix[selectedRoleForMatrix] || {};

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
            statusMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-rose-50 text-rose-800 border border-rose-200"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* SECTION 1: STAFF ROLE ASSIGNMENTS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              Active Team Members & Role Assignments
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Control which operational permissions and data scope apply to each staff member
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 w-fit">
            {staffList.length} Team Members
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Department / Job Title</th>
                <th className="px-4 py-3">Current CRM Role</th>
                <th className="px-4 py-3">Permissions Scope</th>
                {canManageRoles && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffList.map((staff) => {
                const isEditing = editingStaffId === staff.id;
                const roleMeta = ROLE_DESCRIPTIONS[staff.role] || {
                  label: staff.role,
                  desc: "Standard agency role",
                  badge: "bg-slate-100 text-slate-700 border-slate-200",
                };

                return (
                  <tr key={staff.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{staff.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {staff.employeeProfile?.employeeId || staff.email}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">
                        {staff.employeeProfile?.designation || staff.jobTitle || "Staff"}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {staff.employeeProfile?.department || "General"}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedNewRole}
                            onChange={(e) => setSelectedNewRole(e.target.value)}
                            className="bg-white border border-blue-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 shadow-2xs"
                          >
                            {Object.keys(ROLE_DESCRIPTIONS).map((rKey) => (
                              <option key={rKey} value={rKey}>
                                {ROLE_DESCRIPTIONS[rKey].label} ({rKey})
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md font-bold text-[11px] border shadow-2xs ${roleMeta.badge}`}
                        >
                          {roleMeta.label}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 max-w-xs text-[11px] text-slate-500">
                      {roleMeta.desc}
                    </td>

                    {canManageRoles && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              disabled={saving}
                              onClick={() => saveRole(staff.id)}
                              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center gap-1 shadow-2xs disabled:opacity-50"
                            >
                              <Save className="w-3.5 h-3.5" />
                              Save
                            </button>
                            <button
                              disabled={saving}
                              onClick={cancelEdit}
                              className="px-2.5 py-1 rounded-md border border-slate-300 hover:bg-slate-100 text-slate-600 font-semibold text-xs transition flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" />
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => startEdit(staff)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-blue-600 font-semibold text-xs transition inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Change Role
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: INTERACTIVE PERMISSION MATRIX INSPECTOR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              Role Permission Capabilities & Data Scope Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a role to inspect granular read, create, edit, delete, and scope permissions
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700">Inspect Role:</label>
            <select
              value={selectedRoleForMatrix}
              onChange={(e) => setSelectedRoleForMatrix(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 shadow-2xs"
            >
              {Object.keys(ROLE_DESCRIPTIONS).map((rKey) => (
                <option key={rKey} value={rKey}>
                  {ROLE_DESCRIPTIONS[rKey].label} ({rKey})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Role Summary Banner */}
        <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-indigo-950">
              {ROLE_DESCRIPTIONS[selectedRoleForMatrix]?.label || selectedRoleForMatrix}
            </span>
            <p className="text-[11px] text-indigo-800 mt-0.5">
              {ROLE_DESCRIPTIONS[selectedRoleForMatrix]?.desc}
            </p>
          </div>
          <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded bg-indigo-200/80 text-indigo-900">
            Active Definition
          </span>
        </div>

        {/* Permissions Grid Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
              <tr>
                <th className="py-2.5 px-3">Module / Resource</th>
                <th className="py-2.5 px-3 text-center">View</th>
                <th className="py-2.5 px-3 text-center">Scope</th>
                <th className="py-2.5 px-3 text-center">Create</th>
                <th className="py-2.5 px-3 text-center">Edit</th>
                <th className="py-2.5 px-3 text-center">Delete</th>
                <th className="py-2.5 px-3 text-center">Approve / Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.keys(RESOURCE_LABELS).map((resKey) => {
                const resConfig = currentRoleMatrix[resKey] || {};
                const canView = Boolean(resConfig.view?.can);
                const scope = resConfig.view?.scope || (canView ? "ALL" : "NONE");
                const canCreate = Boolean(resConfig.create?.can);
                const canEdit = Boolean(resConfig.edit?.can);
                const canDelete = Boolean(resConfig.delete?.can);
                const canApprove = Boolean(resConfig.approve?.can || resConfig.export?.can);

                return (
                  <tr key={resKey} className="hover:bg-slate-50/60 transition">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {RESOURCE_LABELS[resKey] || resKey}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      {canView ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 inline" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 inline" />
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          scope === "ALL"
                            ? "bg-emerald-100 text-emerald-800"
                            : scope === "ASSIGNED_ONLY"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {scope === "ASSIGNED_ONLY" ? "Assigned Only" : scope}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      {canCreate ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 inline" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 inline" />
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      {canEdit ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 inline" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 inline" />
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      {canDelete ? (
                        <CheckCircle className="w-4 h-4 text-rose-600 inline" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 inline" />
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      {canApprove ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 inline" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 inline" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
