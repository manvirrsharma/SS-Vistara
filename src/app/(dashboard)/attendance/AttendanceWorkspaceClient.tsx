"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import {
  Clock,
  Calendar,
  CheckCircle,
  AlertCircle,
  Building,
  Briefcase,
  Home,
  LogOut,
  LogIn,
  FileSpreadsheet,
  PlusCircle,
  UserCheck,
  Search,
  Check,
  X,
  RefreshCw,
  ChevronRight,
  Filter,
} from "lucide-react";

interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  workMode: "OFFICE" | "FIELD" | "WORK_FROM_HOME";
  status: "PRESENT" | "HALF_DAY" | "ABSENT" | "ON_LEAVE" | "HOLIDAY";
  checkInNotes: string | null;
  checkOutNotes: string | null;
  totalMinutes: number | null;
  isManualEntry: boolean;
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  jobTitle: string | null;
  employeeProfile: {
    employeeId: string | null;
    designation: string | null;
    department: string | null;
    leaveBalance: number | null;
  } | null;
  attendances: AttendanceRecord[];
}

interface LeaveRequestItem {
  id: string;
  userId: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  reviewRemarks: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    employeeProfile: {
      employeeId: string | null;
      designation: string | null;
      department: string | null;
      leaveBalance: number | null;
    } | null;
  };
  reviewedBy: {
    id: string;
    name: string;
  } | null;
}

interface Props {
  currentUser: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  initialTodayRecord: AttendanceRecord | null;
  isAdmin: boolean;
}

export function AttendanceWorkspaceClient({
  currentUser,
  initialTodayRecord,
  isAdmin,
}: Props) {
  const [activeTab, setActiveTab] = useState<"punch" | "history" | "leaves" | "register">(
    isAdmin ? "punch" : "punch"
  );

  // Self Punch-in state
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(initialTodayRecord);
  const [workMode, setWorkMode] = useState<"OFFICE" | "FIELD" | "WORK_FROM_HOME">("OFFICE");
  const [punchNotes, setPunchNotes] = useState("");
  const [isSubmittingPunch, setIsSubmittingPunch] = useState(false);
  const [punchMessage, setPunchMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Personal History state
  const [historyRecords, setHistoryRecords] = useState<AttendanceRecord[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Leave Requests state
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestItem[]>([]);
  const [loadingLeaves, setLoadingLeaves] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: "CASUAL",
    startDate: format(new Date(), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    reason: "",
  });
  const [submittingLeave, setSubmittingLeave] = useState(false);

  // Admin Register state
  const [registerDate, setRegisterDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [staffRegister, setStaffRegister] = useState<StaffMember[]>([]);
  const [loadingRegister, setLoadingRegister] = useState(false);
  const [registerSearch, setRegisterSearch] = useState("");
  const [registerActionLoading, setRegisterActionLoading] = useState<string | null>(null);

  // Live timer for check-in
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch History
  const fetchHistory = async (month: string) => {
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/attendance?mode=history&month=${month}`);
      const data = await res.json();
      if (res.ok) {
        setHistoryRecords(data.records || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Fetch Leaves
  const fetchLeaves = async () => {
    setLoadingLeaves(true);
    try {
      const res = await fetch(`/api/leave-requests?view=${isAdmin ? "all" : "personal"}`);
      const data = await res.json();
      if (res.ok) {
        setLeaveRequests(data.leaveRequests || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingLeaves(false);
    }
  };

  // Fetch Admin Register
  const fetchRegister = async (date: string) => {
    setLoadingRegister(true);
    try {
      const res = await fetch(`/api/attendance?mode=admin-overview&date=${date}`);
      const data = await res.json();
      if (res.ok) {
        setStaffRegister(data.staffMembers || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingRegister(false);
    }
  };

  useEffect(() => {
    if (activeTab === "history") {
      fetchHistory(selectedMonth);
    } else if (activeTab === "leaves") {
      fetchLeaves();
    } else if (activeTab === "register" && isAdmin) {
      fetchRegister(registerDate);
    }
  }, [activeTab, selectedMonth, registerDate]);

  // Handle Self Punch-in / Check-in
  const handleCheckIn = async () => {
    setIsSubmittingPunch(true);
    setPunchMessage(null);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check-in",
          workMode,
          notes: punchNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to check in");
      }
      setTodayRecord(data.attendance);
      setPunchMessage({ type: "success", text: "Checked in successfully! Have a productive day." });
      setPunchNotes("");
    } catch (err: any) {
      setPunchMessage({ type: "error", text: err.message || "An error occurred." });
    } finally {
      setIsSubmittingPunch(false);
    }
  };

  // Handle Self Punch-out / Check-out
  const handleCheckOut = async () => {
    setIsSubmittingPunch(true);
    setPunchMessage(null);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check-out",
          notes: punchNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to check out");
      }
      setTodayRecord(data.attendance);
      setPunchMessage({ type: "success", text: "Checked out successfully! Rest well." });
      setPunchNotes("");
    } catch (err: any) {
      setPunchMessage({ type: "error", text: err.message || "An error occurred." });
    } finally {
      setIsSubmittingPunch(false);
    }
  };

  // Handle Apply Leave
  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingLeave(true);
    try {
      const res = await fetch("/api/leave-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(leaveForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to apply leave");
      setShowApplyModal(false);
      setLeaveForm({
        leaveType: "CASUAL",
        startDate: format(new Date(), "yyyy-MM-dd"),
        endDate: format(new Date(), "yyyy-MM-dd"),
        reason: "",
      });
      fetchLeaves();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingLeave(false);
    }
  };

  // Handle Leave Status Review
  const handleReviewLeave = async (leaveId: string, status: "APPROVED" | "REJECTED" | "CANCELLED") => {
    try {
      const res = await fetch("/api/leave-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leaveId, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update leave status");
      fetchLeaves();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle Admin Manual Attendance marking
  const handleAdminMark = async (userId: string, status: string, mode: string = "OFFICE") => {
    setRegisterActionLoading(userId);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "admin-mark",
          targetUserId: userId,
          date: registerDate,
          status,
          workMode: mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to mark attendance");
      fetchRegister(registerDate);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setRegisterActionLoading(null);
    }
  };

  // Filtered staff register
  const filteredStaff = staffRegister.filter((s) => {
    const q = registerSearch.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.employeeProfile?.employeeId && s.employeeProfile.employeeId.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab("punch")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              activeTab === "punch"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <Clock className="w-4 h-4" />
            Check-In / Out
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              activeTab === "history"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <Calendar className="w-4 h-4" />
            My Monthly History
          </button>

          <button
            onClick={() => setActiveTab("leaves")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              activeTab === "leaves"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Leave Requests
          </button>

          {isAdmin && (
            <button
              onClick={() => setActiveTab("register")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                activeTab === "register"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Daily Staff Register (Admin)
            </button>
          )}
        </div>

        {isAdmin && (
          <a
            href={`/api/attendance/export?month=${selectedMonth}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg shadow-2xs transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Monthly Attendance CSV
          </a>
        )}
      </div>

      {/* TAB 1: PUNCH-IN / CHECK-IN */}
      {activeTab === "punch" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Action Card */}
          <div className="md:col-span-2 bg-white rounded-xl shadow-xs border border-slate-200 p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Today&apos;s Attendance</h3>
                <p className="text-xs text-slate-500">
                  {format(currentTime, "EEEE, MMMM do, yyyy")}
                </p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-mono font-bold text-slate-900">
                  {format(currentTime, "hh:mm:ss a")}
                </span>
                <span className="block text-[10px] text-slate-400">Current Local Time</span>
              </div>
            </div>

            {punchMessage && (
              <div
                className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
                  punchMessage.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {punchMessage.type === "success" ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{punchMessage.text}</span>
              </div>
            )}

            {/* Status overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Check-In
                </span>
                <p className="text-xl font-bold text-slate-800">
                  {todayRecord?.checkIn
                    ? format(new Date(todayRecord.checkIn), "hh:mm a")
                    : "Not Checked In"}
                </p>
                {todayRecord?.workMode && (
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-800">
                    Mode: {todayRecord.workMode.replace(/_/g, " ")}
                  </span>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Check-Out
                </span>
                <p className="text-xl font-bold text-slate-800">
                  {todayRecord?.checkOut
                    ? format(new Date(todayRecord.checkOut), "hh:mm a")
                    : todayRecord?.checkIn
                    ? "In Progress..."
                    : "Pending"}
                </p>
                {todayRecord?.totalMinutes != null && (
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-800">
                    Hours: {(todayRecord.totalMinutes / 60).toFixed(1)} hrs
                  </span>
                )}
              </div>
            </div>

            {/* Mode selection if not checked in */}
            {!todayRecord?.checkIn && (
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Select Working Mode:
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setWorkMode("OFFICE")}
                    className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-1.5 ${
                      workMode === "OFFICE"
                        ? "border-blue-600 bg-blue-50/60 text-blue-900 font-semibold shadow-2xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <Building className="w-5 h-5 text-blue-600" />
                    <span className="text-xs">Office</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWorkMode("FIELD")}
                    className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-1.5 ${
                      workMode === "FIELD"
                        ? "border-blue-600 bg-blue-50/60 text-blue-900 font-semibold shadow-2xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <Briefcase className="w-5 h-5 text-amber-600" />
                    <span className="text-xs">Site / Field Visit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWorkMode("WORK_FROM_HOME")}
                    className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-1.5 ${
                      workMode === "WORK_FROM_HOME"
                        ? "border-blue-600 bg-blue-50/60 text-blue-900 font-semibold shadow-2xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <Home className="w-5 h-5 text-purple-600" />
                    <span className="text-xs">Work From Home</span>
                  </button>
                </div>
              </div>
            )}

            {/* Notes */}
            {(!todayRecord?.checkIn || (todayRecord.checkIn && !todayRecord.checkOut)) && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {todayRecord?.checkIn ? "Check-Out Note / Daily Summary (Optional):" : "Check-In Note (Optional):"}
                </label>
                <input
                  type="text"
                  value={punchNotes}
                  onChange={(e) => setPunchNotes(e.target.value)}
                  placeholder={
                    todayRecord?.checkIn
                      ? "Summary of client visits, deals discussed, or daily tasks completed..."
                      : "e.g. Arrived on time at office / starting morning client calls..."
                  }
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>
            )}

            {/* Punch Action Buttons */}
            <div className="pt-2">
              {!todayRecord?.checkIn ? (
                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={isSubmittingPunch}
                  className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md transition flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
                >
                  <LogIn className="w-5 h-5" />
                  {isSubmittingPunch ? "Checking in..." : "Punch In / Check-In Now"}
                </button>
              ) : !todayRecord.checkOut ? (
                <button
                  type="button"
                  onClick={handleCheckOut}
                  disabled={isSubmittingPunch}
                  className="w-full py-3.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm shadow-md transition flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
                >
                  <LogOut className="w-5 h-5" />
                  {isSubmittingPunch ? "Checking out..." : "Punch Out / Check-Out Now"}
                </button>
              ) : (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-center text-sm font-medium flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  You have completed your daily check-in and check-out for today.
                </div>
              )}
            </div>
          </div>

          {/* Quick Info Sidebar */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5 space-y-4">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" />
                Staff Information
              </h4>
              <div className="text-xs space-y-2 text-slate-600 divide-y divide-slate-100">
                <div className="pt-1 flex justify-between">
                  <span className="text-slate-400">Name</span>
                  <span className="font-semibold text-slate-800">{currentUser.name}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-400">Role</span>
                  <span className="font-semibold text-slate-800">{currentUser.role}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-400">Email</span>
                  <span className="font-medium text-slate-700">{currentUser.email}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setShowApplyModal(true)}
                  className="w-full py-2 px-3 rounded-lg border border-blue-600 text-blue-600 hover:bg-blue-50 font-medium text-xs transition flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  Apply For Leave
                </button>
              </div>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-xl shadow-xs text-white p-5 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Attendance Policy
              </h4>
              <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
                <li>Punch in daily before 10:00 AM.</li>
                <li>Working &lt; 4 hours is logged as Half Day.</li>
                <li>Site visits count as Field work mode.</li>
                <li>Leaves require prior manager approval.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MY MONTHLY HISTORY */}
      {activeTab === "history" && (
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Attendance Log</h3>
              <p className="text-xs text-slate-500">Your daily attendance history for the selected month</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">Select Month:</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => fetchHistory(selectedMonth)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loadingHistory ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {loadingHistory ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading records...</div>
          ) : historyRecords.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No attendance records logged for {selectedMonth}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Work Mode</th>
                    <th className="px-4 py-3">Check In</th>
                    <th className="px-4 py-3">Check Out</th>
                    <th className="px-4 py-3">Hours Logged</th>
                    <th className="px-4 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyRecords.map((r) => {
                    const statusColors = {
                      PRESENT: "bg-emerald-100 text-emerald-800",
                      HALF_DAY: "bg-amber-100 text-amber-800",
                      ABSENT: "bg-rose-100 text-rose-800",
                      ON_LEAVE: "bg-blue-100 text-blue-800",
                      HOLIDAY: "bg-slate-100 text-slate-700",
                    }[r.status] || "bg-slate-100 text-slate-700";

                    return (
                      <tr key={r.id} className="hover:bg-slate-50/60 transition">
                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {format(new Date(r.date), "dd MMM yyyy (EEE)")}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${statusColors}`}>
                            {r.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {r.workMode.replace(/_/g, " ")}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {r.checkIn ? format(new Date(r.checkIn), "hh:mm a") : "-"}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {r.checkOut ? format(new Date(r.checkOut), "hh:mm a") : "-"}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {r.totalMinutes != null ? `${(r.totalMinutes / 60).toFixed(1)} hrs` : "-"}
                        </td>
                        <td className="px-4 py-3 max-w-xs truncate text-slate-500">
                          {r.checkInNotes || r.checkOutNotes || "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LEAVE REQUESTS */}
      {activeTab === "leaves" && (
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {isAdmin ? "Staff Leave Management & Approvals" : "My Leave Applications"}
              </h3>
              <p className="text-xs text-slate-500">
                Apply for leaves, track review status, and view remaining balances
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowApplyModal(true)}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                Apply For Leave
              </button>
              <button
                onClick={fetchLeaves}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loadingLeaves ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {loadingLeaves ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading leave requests...</div>
          ) : leaveRequests.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No leave requests found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    {isAdmin && <th className="px-4 py-3">Employee</th>}
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Days</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaveRequests.map((leave) => {
                    const statusColors = {
                      PENDING: "bg-amber-100 text-amber-800",
                      APPROVED: "bg-emerald-100 text-emerald-800",
                      REJECTED: "bg-rose-100 text-rose-800",
                      CANCELLED: "bg-slate-100 text-slate-600",
                    }[leave.status] || "bg-slate-100 text-slate-600";

                    return (
                      <tr key={leave.id} className="hover:bg-slate-50/60 transition">
                        {isAdmin && (
                          <td className="px-4 py-3">
                            <span className="font-semibold text-slate-900 block">{leave.user.name}</span>
                            <span className="text-[10px] text-slate-400">
                              Bal: {leave.user.employeeProfile?.leaveBalance ?? 12} days
                            </span>
                          </td>
                        )}
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {leave.leaveType}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {format(new Date(leave.startDate), "dd MMM yyyy")} - {format(new Date(leave.endDate), "dd MMM yyyy")}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {Number(leave.totalDays)} {Number(leave.totalDays) > 1 ? "days" : "day"}
                        </td>
                        <td className="px-4 py-3 max-w-xs text-slate-600">
                          {leave.reason}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${statusColors}`}>
                            {leave.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          {isAdmin && leave.status === "PENDING" && (
                            <>
                              <button
                                onClick={() => handleReviewLeave(leave.id, "APPROVED")}
                                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleReviewLeave(leave.id, "REJECTED")}
                                className="px-2.5 py-1 rounded bg-rose-600 text-white font-medium hover:bg-rose-700 transition"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {!isAdmin && leave.status === "PENDING" && (
                            <button
                              onClick={() => handleReviewLeave(leave.id, "CANCELLED")}
                              className="px-2.5 py-1 rounded bg-slate-200 text-slate-700 font-medium hover:bg-slate-300 transition"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ADMIN DAILY REGISTER */}
      {activeTab === "register" && isAdmin && (
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Daily Staff Attendance Register</h3>
              <p className="text-xs text-slate-500">
                View real-time check-in status of all staff members and manually override or mark attendance
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={registerDate}
                onChange={(e) => setRegisterDate(e.target.value)}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={registerSearch}
                  onChange={(e) => setRegisterSearch(e.target.value)}
                  placeholder="Search staff name..."
                  className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 w-44"
                />
              </div>
              <button
                onClick={() => fetchRegister(registerDate)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loadingRegister ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {loadingRegister ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading register...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Role / Dept</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Check-In</th>
                    <th className="px-4 py-3">Check-Out</th>
                    <th className="px-4 py-3">Hours</th>
                    <th className="px-4 py-3 text-right">Admin Quick Mark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStaff.map((staff) => {
                    const todayAtt = staff.attendances?.[0] || null;
                    const status = todayAtt?.status || "NOT_LOGGED";

                    const badgeColor: Record<string, string> = {
                      PRESENT: "bg-emerald-100 text-emerald-800",
                      HALF_DAY: "bg-amber-100 text-amber-800",
                      ABSENT: "bg-rose-100 text-rose-800",
                      ON_LEAVE: "bg-blue-100 text-blue-800",
                      HOLIDAY: "bg-purple-100 text-purple-800",
                      NOT_LOGGED: "bg-slate-100 text-slate-500",
                    };

                    const isActing = registerActionLoading === staff.id;

                    return (
                      <tr key={staff.id} className="hover:bg-slate-50/60 transition">
                        <td className="px-4 py-3">
                          <span className="font-semibold text-slate-900 block">{staff.name}</span>
                          <span className="text-[10px] text-slate-400">
                            {staff.employeeProfile?.employeeId || staff.email}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="block text-slate-800 font-medium">
                            {staff.employeeProfile?.designation || staff.jobTitle || staff.role}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {staff.employeeProfile?.department || "General"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${badgeColor[status] || "bg-slate-100 text-slate-600"}`}>
                            {status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {todayAtt?.workMode ? todayAtt.workMode.replace(/_/g, " ") : "-"}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {todayAtt?.checkIn ? format(new Date(todayAtt.checkIn), "hh:mm a") : "-"}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {todayAtt?.checkOut ? format(new Date(todayAtt.checkOut), "hh:mm a") : "-"}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {todayAtt?.totalMinutes != null ? `${(todayAtt.totalMinutes / 60).toFixed(1)} hrs` : "-"}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                          <button
                            disabled={isActing}
                            onClick={() => handleAdminMark(staff.id, "PRESENT")}
                            className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[10px] font-semibold disabled:opacity-50"
                            title="Mark Present"
                          >
                            Present
                          </button>
                          <button
                            disabled={isActing}
                            onClick={() => handleAdminMark(staff.id, "HALF_DAY")}
                            className="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 text-[10px] font-semibold disabled:opacity-50"
                            title="Mark Half Day"
                          >
                            Half-Day
                          </button>
                          <button
                            disabled={isActing}
                            onClick={() => handleAdminMark(staff.id, "ABSENT")}
                            className="px-2 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-[10px] font-semibold disabled:opacity-50"
                            title="Mark Absent"
                          >
                            Absent
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL: APPLY FOR LEAVE */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Apply For Leave</h3>
              <button
                onClick={() => setShowApplyModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplyLeave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Leave Type</label>
                <select
                  value={leaveForm.leaveType}
                  onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="CASUAL">Casual Leave (CL)</option>
                  <option value="SICK">Sick Leave (SL)</option>
                  <option value="PAID">Paid Leave (PL)</option>
                  <option value="UNPAID">Unpaid / Leave Without Pay (LWP)</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={leaveForm.startDate}
                    onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={leaveForm.endDate}
                    onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Leave</label>
                <textarea
                  required
                  rows={3}
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  placeholder="Please state specific reason for leave..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingLeave}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-2xs transition disabled:opacity-50"
                >
                  {submittingLeave ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
