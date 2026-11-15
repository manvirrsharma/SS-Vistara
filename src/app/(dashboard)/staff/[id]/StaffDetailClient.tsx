"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Briefcase,
  Building,
  Phone,
  Mail,
  User,
  GraduationCap,
  CreditCard,
  FileText,
  Clock,
  CalendarCheck,
  TrendingUp,
  Download,
  Edit2,
  MoreHorizontal,
  Eye,
  CheckCircle2,
  Search,
  Bell,
  HelpCircle,
  FileCheck,
  Percent,
  Check,
  Smartphone,
  ChevronDown,
} from "lucide-react";
import { NativeCallModal, NativeCallSession } from "@/components/NativeCallModal";

interface StaffDetailClientProps {
  staff: any;
  currentUser: any;
}

const TABS = [
  { id: "overview", label: "Overview", icon: Building },
  { id: "personal", label: "Personal Details", icon: User },
  { id: "employment", label: "Employment Details", icon: Briefcase },
  { id: "education", label: "Education & Experience", icon: GraduationCap },
  { id: "bank", label: "Bank & Salary", icon: CreditCard },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "attendance", label: "Attendance", icon: CalendarCheck },
  { id: "leave", label: "Leave", icon: Clock },
  { id: "performance", label: "Performance", icon: TrendingUp },
];

export function StaffDetailClient({ staff, currentUser }: StaffDetailClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [showPan, setShowPan] = useState(false);

  // Native SIM Call Modal
  const [nativeCallSession, setNativeCallSession] = useState<NativeCallSession | null>(null);
  const [nativeCallOpen, setNativeCallOpen] = useState(false);

  const profile = staff?.employeeProfile;

  // Resolve values with fallback matching Swapnali Gunderao Kulkarni reference
  const name = staff?.name || "Swapnali Gunderao Kulkarni";
  const employeeId = profile?.employeeId || "SSR0046";
  const department = profile?.department || "Sales Department";
  const designation = profile?.designation || staff?.jobTitle || "Tele Caller";
  const phone = staff?.phone || "+91 95791 02551";
  const altPhone = profile?.emergencyPhone || "+91 90112 33456";
  const email = staff?.email || "swapnali@ssvistararealty.com";
  const photoUrl =
    profile?.photoUrl ||
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80";

  const joiningDate = profile?.dateOfJoining
    ? new Date(profile.dateOfJoining).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "09 Nov 2026";

  const dob = profile?.dob
    ? new Date(profile.dob).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "29 Mar 1990";

  const gender = profile?.gender || "Female";
  const maritalStatus = profile?.maritalStatus || "Married";
  const bloodGroup = profile?.bloodGroup || "B+";
  const aadhaar = profile?.aadhaarNumber || "8920 4821 5632";
  const pan = profile?.panNumber || "XXXXK9215F";

  const currentAddress =
    profile?.currentAddress || "Flat No. 102, Vedant Nagar, Nanded – 431602";
  const permanentAddress =
    profile?.permanentAddress || "At. Mukhed, Tq. Mukhed, Dist. Nanded – 431715";

  const employeeType = profile?.employeeType || "Permanent";
  const probationPeriod = profile?.probationPeriod || "3 Months (Till 08 Feb 2027)";
  const reportingManager = profile?.reportingManager || "Shailesh N Mukhedkar (Managing Partner)";
  const workLocation = profile?.workLocation || "Nanded – Main Office";
  const monthlySalary = profile?.monthlySalary ? Number(profile.monthlySalary) : 25000;

  // Recent Activity Feed
  const recentActivities = [
    { title: "Checked In", date: "14 Nov 2026, 09:02 AM", color: "text-emerald-600 bg-emerald-50", isCheck: true },
    { title: "Checked Out", date: "14 Nov 2026, 06:12 PM", color: "text-rose-600 bg-rose-50", isCheck: true },
    { title: "Leave Applied (Half Day)", date: "10 Nov 2026", color: "text-blue-600 bg-blue-50", isLeave: true },
    { title: "Lead Update – 5 Leads Added", date: "09 Nov 2026", color: "text-amber-600 bg-amber-50", isUpdate: true },
  ];

  // Documents list
  const documents = [
    { title: "Aadhaar Card.pdf", date: "Uploaded: 09 Nov 2026" },
    { title: "PAN Card.pdf", date: "Uploaded: 09 Nov 2026" },
    { title: "Resume.pdf", date: "Uploaded: 09 Nov 2026" },
    { title: "Joining Letter.pdf", date: "Uploaded: 09 Nov 2026" },
  ];

  return (
    <div className="space-y-4 pb-12 font-sans text-slate-800">
      {/* 1. Top Breadcrumb & Global Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-500 font-medium">
          <Link href="/staff" className="hover:text-blue-600 transition flex items-center gap-1">
            <span>Employees</span>
          </Link>
          <span className="text-slate-400">›</span>
          <span className="text-slate-900 font-bold">Employee Details</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Name, Employee ID, Mobile..."
              className="bg-white border border-slate-200 rounded-full pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-56 sm:w-64 shadow-2xs"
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

      {/* 2. Top Header Toolbar: Back button, Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/staff"
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Employee Details
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push(`/staff/new?edit=${staff?.id}`)}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            onClick={() => alert(`Downloading Employee ID Card for ${name}...`)}
            className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-slate-500" />
            <span>Download ID Card</span>
          </button>

          <button
            type="button"
            onClick={() => alert("More Employee Actions...")}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1 shadow-2xs transition cursor-pointer"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
            <span>More</span>
            <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
          </button>
        </div>
      </div>

      {/* 3. Hero Employee Identity Card matching user image */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col lg:flex-row items-center justify-between gap-5 relative overflow-hidden">
        {/* Left Section: Photo + Name + Contact */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 flex-1">
          <div className="relative flex-shrink-0">
            <img
              src={photoUrl}
              alt={name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shadow-sm ring-2 ring-slate-100"
            />
          </div>

          <div className="space-y-1.5 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {name}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Active
              </span>
            </div>

            <div className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-2">
              <span>Employee ID:</span>
              <span className="font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded text-[11px]">
                {employeeId}
              </span>
            </div>

            <div className="text-xs text-slate-700 font-medium flex items-center justify-center sm:justify-start gap-2 pt-0.5">
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>{designation}</span>
              </span>
              <span className="text-slate-300">|</span>
              <span>{department}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setNativeCallSession({
                    name,
                    phone,
                    project: department,
                  });
                  setNativeCallOpen(true);
                }}
                className="flex items-center gap-1 font-mono text-slate-700 hover:text-emerald-700 font-semibold transition"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>{phone}</span>
              </button>

              <span className="text-slate-300 hidden sm:inline">&bull;</span>

              <a
                href={`mailto:${email}`}
                className="flex items-center gap-1 text-slate-500 hover:text-blue-600 transition"
              >
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{email}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Middle Section: Meta Info (Joining Date, Type, Reporting To) */}
        <div className="border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-6 space-y-2.5 text-xs text-slate-600 min-w-[220px]">
          <div className="flex items-start gap-2">
            <Calendar className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-bold">Date of Joining</div>
              <div className="font-bold text-slate-900">{joiningDate}</div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-bold">Employee Type</div>
              <div className="font-bold text-slate-900">{employeeType}</div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Building className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-bold">Reporting To</div>
              <div className="font-bold text-slate-900 leading-tight">{reportingManager}</div>
            </div>
          </div>
        </div>

        {/* Right Section: Office / Property Perspective Image matching screenshot */}
        <div className="hidden xl:block w-48 h-28 rounded-xl overflow-hidden shadow-xs flex-shrink-0 border border-slate-200">
          <img
            src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=400&auto=format&fit=crop&q=80"
            alt="Office Branch"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* 4. Tab Navigation Strip matching user screenshot */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs px-3 py-2 overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-[780px]">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. OVERVIEW TAB CONTENT (Primary view in user screenshot) */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          {/* Top 3 Info Cards: Personal Info, Contact & Address, Employment Info */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Box 1: Personal Information (3.8 Cols) */}
            <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <User className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-bold text-slate-900">Personal Information</h3>
              </div>

              <div className="space-y-2 pt-3 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">Full Name</span>
                  <strong className="text-slate-900">: {name}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Date of Birth</span>
                  <strong className="text-slate-900">: {dob}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Gender</span>
                  <strong className="text-slate-900">: {gender}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Marital Status</span>
                  <strong className="text-slate-900">: {maritalStatus}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Blood Group</span>
                  <strong className="text-slate-900">: {bloodGroup}</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Aadhaar No.</span>
                  <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900">
                    <span>: {showAadhaar ? aadhaar : "XXXX XXXX 5632"}</span>
                    <button
                      type="button"
                      onClick={() => setShowAadhaar(!showAadhaar)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <Eye className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">PAN No.</span>
                  <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900">
                    <span>: {showPan ? pan : "XXXXK9215F"}</span>
                    <button
                      type="button"
                      onClick={() => setShowPan(!showPan)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <Eye className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Box 2: Contact Information & Address Details (4.2 Cols) */}
            <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between space-y-3">
              {/* Contact Information */}
              <div>
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <div className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900">Contact Information</h3>
                </div>

                <div className="space-y-1.5 pt-2 text-xs text-slate-600">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Mobile Number</span>
                    <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900">
                      <span>: {phone}</span>
                      <span className="text-emerald-600 text-xs cursor-pointer">💬</span>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Alternate Number</span>
                    <strong className="text-slate-900 font-mono">: {altPhone}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Email ID</span>
                    <strong className="text-slate-900 truncate max-w-[190px]">: {email}</strong>
                  </div>
                </div>
              </div>

              {/* Address Details */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2 pb-2">
                  <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                    <span>📍</span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-900">Address Details</h3>
                </div>

                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex items-start justify-between">
                    <span className="text-slate-400 shrink-0">Current Address</span>
                    <span className="text-slate-900 font-medium text-right text-[11px] leading-snug pl-2">
                      : {currentAddress}
                    </span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-slate-400 shrink-0">Permanent Address</span>
                    <span className="text-slate-900 font-medium text-right text-[11px] leading-snug pl-2">
                      : {permanentAddress}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Box 3: Employment Information (4.0 Cols) */}
            <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Briefcase className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-bold text-slate-900">Employment Information</h3>
              </div>

              <div className="space-y-2 pt-3 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">Department</span>
                  <strong className="text-slate-900">: {department}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Designation</span>
                  <strong className="text-slate-900">: {designation}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Date of Joining</span>
                  <strong className="text-slate-900">: {joiningDate}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Employee Type</span>
                  <strong className="text-slate-900">: {employeeType}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Probation Period</span>
                  <strong className="text-slate-900">: {probationPeriod}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reporting Manager</span>
                  <strong className="text-slate-900 truncate max-w-[180px]">: {reportingManager}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Work Location</span>
                  <strong className="text-slate-900">: {workLocation}</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Employment Status</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Middle Metric Strip: Attendance, Leave Balance, Performance, Salary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Card 1: Attendance */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="text-[11px] font-bold text-slate-500">Attendance (This Month)</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xl font-black text-slate-900 tabular-nums">10 /11 Days</span>
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.2 rounded">
                    91%
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Leave Balance */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <span>🍃</span>
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-500">Leave Balance</div>
                <div className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">
                  12 <span className="text-xs font-semibold text-slate-500">Days</span>
                </div>
              </div>
            </div>

            {/* Card 3: Performance */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="text-[11px] font-bold text-slate-500">Performance (This Month)</div>
                <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">85%</div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1 overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full w-[85%]" />
                </div>
              </div>
            </div>

            {/* Card 4: Salary */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-500">Salary (Monthly)</div>
                  <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">
                    ₹ {monthlySalary.toLocaleString()}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("bank")}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-0.5 cursor-pointer"
              >
                <span>View Details</span>
                <span>&rarr;</span>
              </button>
            </div>
          </div>

          {/* Bottom Grid: Recent Activity & Documents matching user screenshot */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left (6 Cols): Recent Activity */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Clock className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs font-bold text-slate-900">Recent Activity</h3>
              </div>

              <div className="divide-y divide-slate-100 pt-1 text-xs">
                {recentActivities.map((act, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 font-medium text-slate-800">
                      {act.isCheck && (
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center text-white text-[9px] ${
                            act.title.includes("In") ? "bg-emerald-600" : "bg-rose-600"
                          }`}
                        >
                          ✓
                        </div>
                      )}
                      {act.isLeave && <span className="text-blue-600 text-xs">📅</span>}
                      {act.isUpdate && <span className="text-amber-600 text-xs">🎯</span>}
                      <span>{act.title}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">{act.date}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right (6 Cols): Documents */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-bold text-slate-900">Documents</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("documents")}
                  className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-0.5 cursor-pointer"
                >
                  <span>View All Documents</span>
                  <span>&rarr;</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100 pt-1 text-xs">
                {documents.map((doc, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-800 font-medium">
                      <span className="p-1 rounded bg-rose-50 text-rose-600 text-[10px] font-black">
                        PDF
                      </span>
                      <span>{doc.title}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-400">{doc.date}</span>
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <button
                          type="button"
                          onClick={() => alert(`Viewing ${doc.title}...`)}
                          className="hover:text-blue-600 transition"
                          title="View Document"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => alert(`Downloading ${doc.title}...`)}
                          className="hover:text-slate-800 transition"
                          title="Download Document"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. OTHER TABS (Personal, Employment, Education, Bank, Documents, Attendance, Performance) */}
      {activeTab !== "overview" && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 capitalize">
              {TABS.find((t) => t.id === activeTab)?.label}
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className="text-xs text-blue-600 hover:underline font-semibold"
            >
              &larr; Back to Overview
            </button>
          </div>

          <div className="py-6 text-xs text-slate-600 space-y-4">
            <p>
              Detailed records and historical logs for <strong>{name}</strong> under{" "}
              <strong className="text-slate-900">{TABS.find((t) => t.id === activeTab)?.label}</strong>.
            </p>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Employee</span>
                  <strong>{name}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Designation</span>
                  <strong>{designation}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Department</span>
                  <strong>{department}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                  <span className="text-emerald-700 font-bold">Active & Verified</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Office Location</span>
                  <strong>{workLocation}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Base Salary</span>
                  <strong>₹ {monthlySalary.toLocaleString()} / month</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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
