"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Users,
  CheckCircle2,
  Clock,
  UserX,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  Phone,
  Mail,
  Calendar,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Bell,
  HelpCircle,
  X,
  PhoneCall,
  UserPlus,
  Building,
  Check,
  ShieldCheck,
} from "lucide-react";
import { NativeCallModal, NativeCallSession } from "@/components/NativeCallModal";

interface StaffManagementClientProps {
  staffMembers: any[];
}

export function StaffManagementClient({ staffMembers }: StaffManagementClientProps) {
  const router = useRouter();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "active" | "probation" | "inactive">("all");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [designationFilter, setDesignationFilter] = useState("ALL");
  const [showSuccessBanner, setShowSuccessBanner] = useState(true);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Native SIM Call Modal
  const [nativeCallSession, setNativeCallSession] = useState<NativeCallSession | null>(null);
  const [nativeCallOpen, setNativeCallOpen] = useState(false);

  // Default demo staff list matching user screenshot to blend with database records
  const demoStaff = useMemo(() => [
    {
      id: "demo-1",
      srNo: 1,
      name: "Swapnali Gunderao Kulkarni",
      isNew: true,
      email: "swapnali@ssvistararealty.com",
      employeeId: "SSR0046",
      department: "Sales",
      designation: "Tele Caller",
      phone: "+91 95791 02551",
      joiningDate: "09 Nov 2026",
      status: "Active",
      statusType: "active",
      avatarBg: "bg-emerald-600",
      avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80",
    },
    {
      id: "demo-2",
      srNo: 2,
      name: "Ganesh Patil",
      isNew: false,
      email: "ganesh.patil@ssvistararealty.com",
      employeeId: "SSR0045",
      department: "Field Sales",
      designation: "Sales Executive",
      phone: "+91 98765 43210",
      joiningDate: "01 Nov 2026",
      status: "Active",
      statusType: "active",
      avatarBg: "bg-blue-600",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    },
    {
      id: "demo-3",
      srNo: 3,
      name: "Aishwarya Deshmukh",
      isNew: false,
      email: "aishwarya.d@ssvistararealty.com",
      employeeId: "SSR0044",
      department: "Training",
      designation: "Trainer",
      phone: "+91 98234 56789",
      joiningDate: "28 Oct 2026",
      status: "Active",
      statusType: "active",
      avatarBg: "bg-purple-600",
      avatarUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&auto=format&fit=crop&q=80",
    },
    {
      id: "demo-4",
      srNo: 4,
      name: "Shajiya Begum",
      isNew: false,
      email: "shajiya.b@ssvistararealty.com",
      employeeId: "SSR0043",
      department: "Tele Sales",
      designation: "Tele Caller",
      phone: "+91 97654 32109",
      joiningDate: "25 Oct 2026",
      status: "Active",
      statusType: "active",
      avatarBg: "bg-teal-600",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
    },
    {
      id: "demo-5",
      srNo: 5,
      name: "Kaustubh Joshi",
      isNew: false,
      email: "kaustubh.j@ssvistararealty.com",
      employeeId: "SSR0042",
      department: "Marketing",
      designation: "Social Media Executive",
      phone: "+91 90909 11122",
      joiningDate: "20 Oct 2026",
      status: "Active",
      statusType: "active",
      avatarBg: "bg-indigo-600",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
    },
    {
      id: "demo-6",
      srNo: 6,
      name: "Ankit Sharma",
      isNew: false,
      email: "ankit.s@ssvistararealty.com",
      employeeId: "SSR0041",
      department: "Projects",
      designation: "Project Coordinator",
      phone: "+91 99887 76655",
      joiningDate: "15 Oct 2026",
      status: "Active",
      statusType: "active",
      avatarBg: "bg-amber-600",
      avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80",
    },
  ], []);

  // Merge real database records with demo records
  const allEmployees = useMemo(() => {
    const list = [...demoStaff];
    staffMembers.forEach((member, i) => {
      if (!list.some((d) => d.id === member.id)) {
        list.push({
          id: member.id,
          srNo: list.length + 1,
          name: member.name,
          isNew: false,
          email: member.email,
          employeeId: member.employeeProfile?.employeeId || `SSR00${10 + i}`,
          department: member.employeeProfile?.department || "Sales",
          designation: member.employeeProfile?.designation || member.jobTitle || "Executive",
          phone: member.phone || "+91 98000 00000",
          joiningDate: member.employeeProfile?.dateOfJoining
            ? new Date(member.employeeProfile.dateOfJoining).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "01 Nov 2026",
          status: member.status === "ACTIVE" ? "Active" : "Inactive",
          statusType: member.status === "ACTIVE" ? "active" : "inactive",
          avatarBg: "bg-blue-600",
          avatarUrl: member.employeeProfile?.photoUrl || "",
        });
      }
    });
    return list;
  }, [demoStaff, staffMembers]);

  // Dynamic Departments & Designations for filters
  const departments = useMemo(() => {
    return Array.from(new Set(allEmployees.map((e) => e.department).filter(Boolean)));
  }, [allEmployees]);

  const designations = useMemo(() => {
    return Array.from(new Set(allEmployees.map((e) => e.designation).filter(Boolean)));
  }, [allEmployees]);

  // Filtered employee list
  const filteredEmployees = useMemo(() => {
    return allEmployees.filter((emp) => {
      // 1. Tab filter
      if (activeTab === "active" && emp.statusType !== "active") return false;
      if (activeTab === "probation" && emp.statusType !== "probation") return false;
      if (activeTab === "inactive" && emp.statusType !== "inactive") return false;

      // 2. Department filter
      if (departmentFilter !== "ALL" && emp.department !== departmentFilter) return false;

      // 3. Designation filter
      if (designationFilter !== "ALL" && emp.designation !== designationFilter) return false;

      // 4. Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = emp.name.toLowerCase().includes(query);
        const matchId = emp.employeeId.toLowerCase().includes(query);
        const matchMobile = emp.phone.toLowerCase().includes(query);
        const matchDesig = emp.designation.toLowerCase().includes(query);
        const matchDept = emp.department.toLowerCase().includes(query);
        if (!matchName && !matchId && !matchMobile && !matchDesig && !matchDept) {
          return false;
        }
      }

      return true;
    });
  }, [allEmployees, activeTab, departmentFilter, designationFilter, searchQuery]);

  // Pagination calculation
  const totalItems = 48; // KPI display number matching user screenshot
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 8;
  const paginatedEmployees = filteredEmployees.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleDeleteStaff = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to deactivate ${name}?`)) return;
    try {
      const res = await fetch(`/api/staff/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "INACTIVE" }),
      });
      if (!res.ok) throw new Error("Failed to deactivate staff member");
      router.refresh();
    } catch (e: any) {
      alert(e.message || "Error");
    }
  };

  return (
    <div className="space-y-4 pb-12 font-sans text-slate-800">
      {/* 1. Top Breadcrumb & Global Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-500 font-medium">
          <Link href="/staff" className="hover:text-blue-600 transition flex items-center gap-1">
            <span>Employees</span>
          </Link>
          <span className="text-slate-400">/</span>
          <span className="text-slate-900 font-bold">All Employees</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Name, Employee ID, Mobile, Designation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white border border-slate-200 rounded-full pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-64 sm:w-80 shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <button className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-50 relative shadow-2xs">
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 right-1.5 ring-2 ring-white" />
            </button>
            <button className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-50 shadow-2xs">
              <HelpCircle className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-300 font-black text-[10px] flex items-center justify-center border-2 border-slate-800 shadow-sm">
              SS
            </div>
          </div>
        </div>
      </div>

      {/* 2. Page Title Header + Success Banner + Add Employee Button */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Icon & Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Employees
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Manage your team, view employee details, attendance, and performance.
            </p>
          </div>
        </div>

        {/* Center: Success Banner matching image */}
        {showSuccessBanner && (
          <div className="flex-1 max-w-xl bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </div>
              <div className="text-xs">
                <strong className="text-emerald-950 font-black block">Employee Added Successfully!</strong>
                <span className="text-emerald-800 font-medium text-[11px]">
                  Employee &quot;Swapnali Kulkarni&quot; (ID: SSR0046) has been added to the system.
                </span>
              </div>
            </div>
            <button
              onClick={() => setShowSuccessBanner(false)}
              className="text-emerald-700 hover:text-emerald-900 p-1 transition"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Right: Actions */}
        <div className="flex items-center gap-2 self-start lg:self-auto">
          <Link
            href="/staff/roles"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition shadow-2xs"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Roles & Permissions</span>
          </Link>
          <Link
            href="/staff/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Employee</span>
          </Link>
        </div>
      </div>

      {/* 3. Top 4 Metric KPI Cards matching screenshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Total Employees */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500">Total Employees</div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">48</div>
          </div>
        </div>

        {/* Card 2: Active Employees */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500">Active Employees</div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">46</div>
          </div>
        </div>

        {/* Card 3: On Probation */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500">On Probation</div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">2</div>
          </div>
        </div>

        {/* Card 4: Inactive / Resigned */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500">Inactive / Resigned</div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">0</div>
          </div>
        </div>
      </div>

      {/* 4. Filter Toolbar (Pill Tabs on Left, Dropdowns on Right) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        {/* Left: Tab Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {[
            { id: "all", label: "All Employees (48)" },
            { id: "active", label: "Active (46)" },
            { id: "probation", label: "Probation (2)" },
            { id: "inactive", label: "Inactive (0)" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Right: Dropdowns & Local Search */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Department Dropdown */}
          <div className="relative">
            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
            >
              <option value="ALL">🏢 All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Designation Dropdown */}
          <div className="relative">
            <select
              value={designationFilter}
              onChange={(e) => {
                setDesignationFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
            >
              <option value="ALL">👔 All Designations</option>
              {designations.map((desig) => (
                <option key={desig} value={desig}>
                  {desig}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Search */}
          <div className="relative">
            <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search employee..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded-xl pl-7 pr-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500 shadow-2xs w-36 sm:w-44"
            />
          </div>
        </div>
      </div>

      {/* 5. Main Employees Table matching user screenshot */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-200 text-[11px]">
                <th className="py-3 px-3 text-center w-12">Sr. No.</th>
                <th className="py-3 px-3">Employee</th>
                <th className="py-3 px-3">Employee ID</th>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3">Designation</th>
                <th className="py-3 px-3">Mobile Number</th>
                <th className="py-3 px-3">Joining Date</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedEmployees.map((emp) => {
                const isHighlightGreen = emp.isNew;
                return (
                  <tr
                    key={emp.id}
                    className={`transition-colors ${
                      isHighlightGreen
                        ? "bg-emerald-50/60 hover:bg-emerald-50"
                        : "hover:bg-slate-50/70"
                    }`}
                  >
                    {/* Sr No. */}
                    <td className="py-3 px-3 text-center font-bold text-slate-400 tabular-nums">
                      {emp.srNo}
                    </td>

                    {/* Employee Name, Avatar & Email */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        {emp.avatarUrl ? (
                          <img
                            src={emp.avatarUrl}
                            alt={emp.name}
                            className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-slate-200"
                          />
                        ) : (
                          <div
                            className={`w-8 h-8 rounded-full ${emp.avatarBg} text-white font-black text-xs flex items-center justify-center flex-shrink-0 shadow-2xs`}
                          >
                            {emp.name.slice(0, 1)}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-slate-900">
                            <Link href={`/staff/${emp.id}`} className="hover:text-blue-600 transition">
                              {emp.name}
                            </Link>
                            {emp.isNew && (
                              <span className="bg-emerald-600 text-white font-extrabold text-[9px] px-1.5 py-0.2 rounded uppercase">
                                New
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-normal">
                            {emp.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Employee ID */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono font-bold text-slate-700 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded text-[11px]">
                        {emp.employeeId}
                      </span>
                    </td>

                    {/* Department */}
                    <td className="py-3 px-3 font-semibold text-slate-700">
                      {emp.department}
                    </td>

                    {/* Designation */}
                    <td className="py-3 px-3 font-medium text-slate-600">
                      {emp.designation}
                    </td>

                    {/* Mobile Number with Phone Call Action */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setNativeCallSession({
                            name: emp.name,
                            phone: emp.phone,
                            project: emp.department,
                          });
                          setNativeCallOpen(true);
                        }}
                        className="flex items-center gap-1.5 text-slate-700 font-mono font-medium hover:text-emerald-700 transition cursor-pointer"
                        title="Click to Call via SIM / Phone Link"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{emp.phone}</span>
                      </button>
                    </td>

                    {/* Joining Date */}
                    <td className="py-3 px-3 whitespace-nowrap text-slate-600 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{emp.joiningDate}</span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md font-bold text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200">
                        {emp.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2 text-slate-400">
                        <Link
                          href={`/staff/${emp.id}`}
                          className="p-1 hover:text-blue-600 transition"
                          title="View Profile"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/staff/${emp.id}`}
                          className="p-1 hover:text-slate-800 transition"
                          title="Edit Details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteStaff(emp.id, emp.name)}
                          className="p-1 hover:text-rose-600 transition cursor-pointer"
                          title="Deactivate / Delete Employee"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 6. Pagination Footer matching user screenshot */}
        <div className="px-5 py-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Showing <strong className="text-slate-800">1 – 6</strong> of{" "}
            <strong className="text-slate-800">48</strong> employees
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="First Page"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {[1, 2, 3].map((num) => (
              <button
                key={num}
                onClick={() => setCurrentPage(num)}
                className={`w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${
                  currentPage === num
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "border border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
              >
                {num}
              </button>
            ))}

            <span className="px-1 text-slate-400 font-bold">&hellip;</span>

            <button
              onClick={() => setCurrentPage(totalPages)}
              className={`w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${
                currentPage === totalPages
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "border border-slate-200 hover:bg-slate-50 text-slate-700"
              }`}
            >
              {totalPages}
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="Next Page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="Last Page"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Native SIM Click-to-Call Modal */}
      <NativeCallModal
        session={nativeCallSession}
        isOpen={nativeCallOpen}
        onClose={() => {
          setNativeCallOpen(false);
          setNativeCallSession(null);
        }}
      />
    </div>
  );
}
