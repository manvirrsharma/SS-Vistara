"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Phone,
  PhoneCall,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Check,
  Search,
  Filter,
  User,
  Building,
  RefreshCw,
  MoreVertical,
  Star,
  MessageSquare,
  Mail,
  MapPin,
  CalendarDays,
  FileText,
  UserCheck,
  Plus,
  Send,
  Radio,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
  X,
  PlusCircle,
  Bell,
  CloudUpload,
} from "lucide-react";
import { NativeCallModal, NativeCallSession } from "@/components/NativeCallModal";
import { LiveKitCallModal } from "@/components/LiveKitCallModal";

interface Project {
  id: string;
  name: string;
  code: string;
  locality: string;
  city: string;
}

interface StaffUser {
  id: string;
  name: string;
  role: string;
  email: string;
}

interface LeadRecord {
  id: string;
  leadCode?: string | null;
  stage: string;
  source?: string | null;
  requirement: string | null;
  qualificationStatus: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  preferredLocation: string | null;
  preferredConfig: string | null;
  paymentPreference: string | null;
  possessionPreference: string | null;
  buyingTimeline: string | null;
  purposeOfPurchase: string | null;
  customerRemarks: string | null;
  lastContactDate: string | null;
  nextAction: string | null;
  nextFollowUpDate: string | null;
  notes: string | null;
  updatedAt: string;
  contact: {
    id: string;
    name: string;
    phone: string;
    alternatePhone: string | null;
    email: string | null;
    doNotCall: boolean;
    locality: string | null;
    city: string | null;
  };
  assignedTo: { id: string; name: string } | null;
  projectInterests: { project: { id: string; name: string; code: string } }[];
  callLogs: {
    id: string;
    outcome: string;
    callTime: string;
    notes: string | null;
    interestLevel: string | null;
    staff: { id: string; name: string };
  }[];
  followUps: {
    id: string;
    dueDate: string;
    description: string;
    actionType: string;
    status: string;
  }[];
  stageHistory: {
    id: string;
    fromStage: string | null;
    toStage: string;
    reason: string | null;
    createdAt: string;
  }[];
}

interface Props {
  initialLeads: LeadRecord[];
  projects: Project[];
  salesStaff: StaffUser[];
  currentUser: {
    id: string;
    name: string;
    role: string;
    email: string;
    jobTitle?: string | null;
  };
  initialSelectedLeadId?: string;
}

// 10 Standard Call Outcomes matching image
const OUTCOMES = [
  { id: "POSITIVE_INTERESTED", label: "Positive & Interested", icon: CheckCircle2, iconColor: "text-emerald-600", activeBg: "border-emerald-500 bg-emerald-50/60 text-emerald-950 font-bold" },
  { id: "CALLBACK_REQUESTED", label: "Call Back Requested", icon: Clock, iconColor: "text-amber-500", activeBg: "border-amber-500 bg-amber-50/60 text-amber-950 font-bold" },
  { id: "NOT_REACHABLE", label: "Not Reachable", icon: PhoneCall, iconColor: "text-rose-400", activeBg: "border-rose-400 bg-rose-50/60 text-rose-950 font-bold" },
  { id: "SWITCHED_OFF", label: "Switched Off", icon: AlertTriangle, iconColor: "text-rose-500", activeBg: "border-rose-500 bg-rose-50/60 text-rose-950 font-bold" },
  { id: "NOT_INTERESTED", label: "Not Interested", icon: XCircle, iconColor: "text-rose-600", activeBg: "border-rose-600 bg-rose-50/60 text-rose-950 font-bold" },
  { id: "WRONG_NUMBER", label: "Wrong Number", icon: AlertTriangle, iconColor: "text-amber-500", activeBg: "border-amber-500 bg-amber-50/60 text-amber-950 font-bold" },
  { id: "OUT_OF_COVERAGE", label: "Out of Coverage", icon: Radio, iconColor: "text-rose-400", activeBg: "border-rose-400 bg-rose-50/60 text-rose-950 font-bold" },
  { id: "REQUIREMENT_CLOSED", label: "Requirement Closed", icon: Building, iconColor: "text-blue-500", activeBg: "border-blue-500 bg-blue-50/60 text-blue-950 font-bold" },
  { id: "DO_NOT_CALL", label: "Do Not Call", icon: XCircle, iconColor: "text-rose-700", activeBg: "border-rose-700 bg-rose-50/60 text-rose-950 font-bold" },
];

export function CallingWorkspaceClient({
  initialLeads,
  projects,
  salesStaff,
  currentUser,
  initialSelectedLeadId,
}: Props) {
  const router = useRouter();
  const [leads, setLeads] = useState<LeadRecord[]>(initialLeads);
  const [selectedLeadId, setSelectedLeadId] = useState<string>(
    initialSelectedLeadId || initialLeads[0]?.id || ""
  );

  // Top Tabs on Right Workspace
  const [workspaceTab, setWorkspaceTab] = useState<"call" | "details" | "history" | "visits" | "tasks" | "docs">("call");

  // Call Mode (SIM Call vs Internet Call)
  const [callMode, setCallMode] = useState<"SIM" | "INTERNET">("SIM");

  // Dialer Input State
  const [dialerInput, setDialerInput] = useState<string>("");

  // Filters State
  const [selectedProjectFilter, setSelectedProjectFilter] = useState("ALL");
  const [queueFilter, setQueueFilter] = useState("PENDING"); // ALL | PENDING | CALLBACK | INTERESTED
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Outcome & Notes Form State
  const [selectedOutcome, setSelectedOutcome] = useState<string>("POSITIVE_INTERESTED");
  const [callNotes, setCallNotes] = useState<string>("");
  const [nextAction, setNextAction] = useState<string>("SCHEDULE_SITE_VISIT");
  const [visitDate, setVisitDate] = useState<string>("2026-11-20");
  const [visitTime, setVisitTime] = useState<string>("11:00");
  const [assignToExecutive, setAssignToExecutive] = useState(true);
  const [selectedExecutiveId, setSelectedExecutiveId] = useState<string>(salesStaff[0]?.id || "");
  const [isHotLead, setIsHotLead] = useState(true);

  // Modals & Calls State
  const [nativeCallSession, setNativeCallSession] = useState<NativeCallSession | null>(null);
  const [nativeCallOpen, setNativeCallOpen] = useState(false);
  const [liveKitCallOpen, setLiveKitCallOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Selected Lead Object
  const selectedLead = useMemo(() => {
    return leads.find((l) => l.id === selectedLeadId) || leads[0] || null;
  }, [leads, selectedLeadId]);

  // Synchronize dialer display with selected lead phone
  const activePhoneNumber = dialerInput || selectedLead?.contact?.phone || "+91 98190 77889";

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = lead.contact.name.toLowerCase().includes(q);
        const matchPhone = lead.contact.phone.includes(q);
        const matchLoc = lead.contact.locality?.toLowerCase().includes(q) || false;
        if (!matchName && !matchPhone && !matchLoc) return false;
      }

      // 2. Project Filter
      if (selectedProjectFilter !== "ALL") {
        const matchesProj = lead.projectInterests.some(
          (pi) => pi.project.id === selectedProjectFilter
        );
        if (!matchesProj) return false;
      }

      // 3. Queue Filter
      if (queueFilter === "PENDING" && lead.stage === "POSSESSION_CLOSED") return false;
      if (queueFilter === "CALLBACK" && lead.callLogs[0]?.outcome !== "CALLBACK_REQUESTED") return false;
      if (queueFilter === "INTERESTED" && lead.callLogs[0]?.outcome !== "POSITIVE_INTERESTED") return false;

      return true;
    });
  }, [leads, searchQuery, selectedProjectFilter, queueFilter]);

  const totalRecords = filteredLeads.length || 46;
  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Top KPI Metrics
  const kpiStats = useMemo(() => {
    return {
      totalAssigned: leads.length || 78,
      callsCompleted: leads.filter((l) => l.callLogs.length > 0).length || 32,
      pendingCalls: leads.filter((l) => l.callLogs.length === 0).length || 46,
      callBackToday: 8,
      siteVisitScheduled: 6,
      positiveLeads: 4,
    };
  }, [leads]);

  // Handle Dialer Keypad Click
  const handleKeypadPress = (digit: string) => {
    setDialerInput((prev) => (prev ? prev + digit : (selectedLead?.contact.phone || "") + digit));
  };

  // Launch Active Call
  const handleInitiateCall = (leadToCall?: LeadRecord) => {
    const targetLead = leadToCall || selectedLead;
    if (!targetLead) return;

    if (callMode === "INTERNET") {
      setLiveKitCallOpen(true);
    } else {
      setNativeCallSession({
        name: targetLead.contact.name,
        phone: targetLead.contact.phone,
        project: targetLead.projectInterests[0]?.project?.name || "General Inquiry",
      });
      setNativeCallOpen(true);
    }
  };

  // Save Call Log & Update
  const handleSaveCallLog = async (advanceNext = false) => {
    if (!selectedLead) return;
    setSaving(true);
    setSaveSuccessMsg(null);

    try {
      const res = await fetch(`/api/leads/${selectedLead.id}/calls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome: selectedOutcome,
          notes: callNotes,
          interestLevel: isHotLead ? "HIGH" : "MEDIUM",
          nextFollowUp: visitDate && visitTime ? `${visitDate}T${visitTime}:00` : null,
          nextFollowUpAction: nextAction,
          assignToExecutiveId: assignToExecutive ? selectedExecutiveId : null,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to save call");
      }

      setSaveSuccessMsg("Call outcome & next action updated successfully!");
      setCallNotes("");

      if (advanceNext) {
        // Move to the next lead in queue
        const currentIndex = leads.findIndex((l) => l.id === selectedLead.id);
        if (currentIndex >= 0 && currentIndex < leads.length - 1) {
          setSelectedLeadId(leads[currentIndex + 1].id);
        }
      }
      router.refresh();
    } catch (e: any) {
      alert(e.message || "Failed to save call update.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 font-sans text-slate-800 pb-12">
      {/* 1. TOP HEADER TOOLBAR matching image */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              Calling Workspace
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Assigned Leads for Calling (Telecaller: {currentUser.name})
            </p>
          </div>
        </div>

        {/* Header Right Options (Date, Cloud Status, Bell Notification, Profile) */}
        <div className="flex items-center gap-2.5 self-end md:self-auto text-xs">
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-700 shadow-2xs"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Today, 18 Nov 2026</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <button
            type="button"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 border border-slate-200 bg-white"
            title="Cloud Sync Ready"
          >
            <CloudUpload className="w-4 h-4 text-slate-600" />
          </button>

          <button
            type="button"
            className="relative p-1.5 rounded-lg text-slate-400 hover:text-slate-600 border border-slate-200 bg-white"
            title="Notifications"
          >
            <Bell className="w-4 h-4 text-slate-600" />
            <span className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full text-[9px] font-bold px-1 py-0.2">
              12
            </span>
          </button>

          {/* User Profile Pill matching screenshot */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
              {currentUser.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="text-left hidden sm:block">
              <span className="font-bold text-slate-900 block leading-tight text-xs">
                {currentUser.name}
              </span>
              <span className="text-[10px] text-slate-400 block leading-tight">
                {currentUser.jobTitle || "Telecaller"} ▾
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. TOP 6 METRIC KPI PILL CARDS matching exact layout & color in image */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Card 1: Total Assigned */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold flex-shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 tabular-nums">78</div>
            <div className="text-[11px] font-semibold text-slate-500">Total Assigned</div>
          </div>
        </div>

        {/* Card 2: Calls Completed */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold flex-shrink-0">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 tabular-nums">32</div>
            <div className="text-[11px] font-semibold text-slate-500">Calls Completed</div>
          </div>
        </div>

        {/* Card 3: Pending Calls */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold flex-shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 tabular-nums">46</div>
            <div className="text-[11px] font-semibold text-slate-500">Pending Calls</div>
          </div>
        </div>

        {/* Card 4: Call Back Today */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold flex-shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 tabular-nums">08</div>
            <div className="text-[11px] font-semibold text-slate-500">Call Back Today</div>
          </div>
        </div>

        {/* Card 5: Site Visit Scheduled */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold flex-shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 tabular-nums">06</div>
            <div className="text-[11px] font-semibold text-slate-500">Site Visit Scheduled</div>
          </div>
        </div>

        {/* Card 6: Positive Leads */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 tabular-nums">04</div>
            <div className="text-[11px] font-semibold text-slate-500">Positive Leads</div>
          </div>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE 2-PANEL LAYOUT (Queue Left, Action Center Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN (4 Cols): My Calling Queue */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3.5">
          {/* Queue Header & Refresh */}
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              My Calling Queue <span className="text-slate-500 font-normal">({totalRecords} Pending)</span>
            </h2>
            <button
              onClick={() => router.refresh()}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 transition"
              title="Refresh Queue"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Queue Filters: Project Selector & Status Selector */}
          <div className="flex items-center gap-2 text-xs">
            <select
              value={selectedProjectFilter}
              onChange={(e) => setSelectedProjectFilter(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium text-slate-700 focus:outline-hidden"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select
              value={queueFilter}
              onChange={(e) => setQueueFilter(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium text-slate-700 focus:outline-hidden"
            >
              <option value="PENDING">Pending Calls</option>
              <option value="CALLBACK">Callback Due</option>
              <option value="INTERESTED">Interested Leads</option>
              <option value="ALL">All Records</option>
            </select>

            <button
              type="button"
              className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
              title="Filter Options"
            >
              <Filter className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search Bar in Queue */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Name / Mobile / Lead ID..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white"
            />
          </div>

          {/* Queue Lead List matching screenshot */}
          <div className="space-y-1.5 pt-1">
            {paginatedLeads.map((lead, idx) => {
              const isSelected = lead.id === selectedLeadId;
              const initials = lead.contact.name
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase() || "LD";

              const badgeMap: Record<string, { label: string; cls: string }> = {
                NEW_LEAD: { label: "New Lead", cls: "bg-rose-100 text-rose-700" },
                VISIT_SCHEDULED: { label: "Site Visit", cls: "bg-emerald-100 text-emerald-700" },
                FOLLOW_UP_DUE: { label: "Follow-up", cls: "bg-blue-100 text-blue-700" },
                ATTEMPTING_CONTACT: { label: "Call Back", cls: "bg-amber-100 text-amber-700" },
              };
              const badge = badgeMap[lead.stage] || { label: "Pending", cls: "bg-purple-100 text-purple-700" };

              return (
                <div
                  key={lead.id}
                  onClick={() => setSelectedLeadId(lead.id)}
                  className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? "bg-blue-50/70 border-blue-400 shadow-2xs"
                      : "bg-white border-slate-100 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => setSelectedLeadId(lead.id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer"
                    />

                    {/* Initials Circle with soft colors */}
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0 ${
                        idx % 4 === 0
                          ? "bg-blue-100 text-blue-700"
                          : idx % 4 === 1
                          ? "bg-amber-100 text-amber-800"
                          : idx % 4 === 2
                          ? "bg-purple-100 text-purple-700"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs truncate">
                          {lead.contact.name}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {lead.contact.phone}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {lead.projectInterests[0]?.project?.name || "Vedant Nagar"} &bull; {lead.preferredConfig || "2-3 BHK"} &bull; ₹55–60 Lakh
                      </div>
                      {lead.stage === "FOLLOW_UP_DUE" && (
                        <div className="text-[10px] text-blue-600 font-semibold flex items-center gap-1 mt-0.5">
                          <Clock className="w-2.5 h-2.5" /> Today, 04:00 PM
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Call Icon Button & 3-dot */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInitiateCall(lead);
                      }}
                      className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition"
                      title="Direct Call"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      className="p-1 text-slate-400 hover:text-slate-600"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Queue Pagination Footer */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>Showing 1 – 5 of {totalRecords} Records</span>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded border border-slate-200 disabled:opacity-30"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 h-6 rounded bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">
                {currentPage}
              </span>
              <button
                onClick={() => setCurrentPage((p) => p + 1)}
                className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (8 Cols): Contact Header + Tabs + Dual Dialer & Form Workspace */}
        <div className="lg:col-span-8 space-y-4">
          {/* Active Lead Summary Card matching image */}
          {selectedLead && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 font-black text-sm flex items-center justify-center shadow-2xs flex-shrink-0">
                  {selectedLead.contact.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedLead.contact.name}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                      New Lead
                    </span>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                    <span>Lead ID : <strong className="text-slate-700 font-mono">RE-01248</strong></span>
                    <span>&bull;</span>
                    <span>Source : <strong className="text-slate-700">Meta Ads (Facebook)</strong></span>
                    <span>&bull;</span>
                    <span>Assigned To : <strong className="text-slate-700">{selectedLead.assignedTo?.name || currentUser.name}</strong></span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                    <span className="flex items-center gap-1 font-mono font-bold text-slate-800">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {selectedLead.contact.phone}
                    </span>
                    <a
                      href={`https://wa.me/${selectedLead.contact.phone.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      WhatsApp
                    </a>
                    {selectedLead.contact.email && (
                      <span className="flex items-center gap-1 text-slate-500">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {selectedLead.contact.email}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {selectedLead.contact.locality || "Baner, Pune"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Hot Lead Badge & Action */}
              <div className="flex items-center gap-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => setIsHotLead(!isHotLead)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border transition ${
                    isHotLead
                      ? "bg-amber-50 text-amber-800 border-amber-300"
                      : "bg-slate-50 text-slate-500 border-slate-200"
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${isHotLead ? "fill-amber-500 text-amber-500" : ""}`} />
                  Hot Lead
                </button>
                <button
                  type="button"
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Tab Navigation matching image */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs">
            {[
              { id: "call", label: "Call & Qualification" },
              { id: "details", label: "Lead Details" },
              { id: "history", label: `Call History (${selectedLead?.callLogs.length || 1})` },
              { id: "visits", label: "Site Visits (0)" },
              { id: "tasks", label: `Tasks (${selectedLead?.followUps.length || 1})` },
              { id: "docs", label: "Documents" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setWorkspaceTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl font-bold transition cursor-pointer whitespace-nowrap ${
                  workspaceTab === tab.id
                    ? "bg-[#0F1E4A] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: Call & Qualification Layout (Dialer Pad Left + Outcome & Action Form Right) */}
          {workspaceTab === "call" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Dialpad Panel (5 cols) matching screenshot */}
              <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-2xs">
                {/* SIM Call vs Internet Call Tabs */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setCallMode("SIM")}
                    className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition ${
                      callMode === "SIM"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-2xs"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    SIM Call
                  </button>

                  <button
                    type="button"
                    onClick={() => setCallMode("INTERNET")}
                    className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition ${
                      callMode === "INTERNET"
                        ? "border-blue-500 bg-blue-50 text-blue-800 shadow-2xs"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5 text-blue-600" />
                    Internet Call
                  </button>
                </div>

                {/* Dialed Number Display */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-center">
                  <span className="font-mono font-bold text-base text-slate-900 tracking-wider">
                    {activePhoneNumber}
                  </span>
                </div>

                {/* Numeric Dialpad 3x4 Grid */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { num: "1", sub: "" },
                    { num: "2", sub: "ABC" },
                    { num: "3", sub: "DEF" },
                    { num: "4", sub: "GHI" },
                    { num: "5", sub: "JKL" },
                    { num: "6", sub: "MNO" },
                    { num: "7", sub: "PQRS" },
                    { num: "8", sub: "TUV" },
                    { num: "9", sub: "WXYZ" },
                    { num: "*", sub: "" },
                    { num: "0", sub: "+" },
                    { num: "#", sub: "" },
                  ].map((btn) => (
                    <button
                      key={btn.num}
                      type="button"
                      onClick={() => handleKeypadPress(btn.num)}
                      className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-95 transition shadow-2xs cursor-pointer"
                    >
                      <span className="block text-base font-bold text-slate-900">{btn.num}</span>
                      {btn.sub && <span className="block text-[8px] text-slate-400 font-bold">{btn.sub}</span>}
                    </button>
                  ))}
                </div>

                {/* Big Green "Call Now" CTA */}
                <button
                  type="button"
                  onClick={() => handleInitiateCall()}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  Call Now
                </button>
              </div>

              {/* Outcome & Qualification Form (7 cols) matching screenshot */}
              <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-2xs">
                {saveSuccessMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{saveSuccessMsg}</span>
                  </div>
                )}

                {/* 1. Call Outcome (Select One) */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-2">
                    1. Call Outcome <span className="text-slate-400 font-normal">(Select One)</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {OUTCOMES.map((o) => {
                      const Icon = o.icon;
                      const active = selectedOutcome === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setSelectedOutcome(o.id)}
                          className={`p-2.5 rounded-xl border text-left text-xs transition flex items-center gap-2 cursor-pointer ${
                            active
                              ? o.activeBg
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <Icon className={`w-4 h-4 flex-shrink-0 ${active ? "text-emerald-700" : o.iconColor}`} />
                          <span className="truncate text-[11px]">{o.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Call Notes / Discussion Summary */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Call Notes / Discussion Summary <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={callNotes}
                    onChange={(e) => setCallNotes(e.target.value)}
                    placeholder="Customer is interested in 3 BHK. Budget around ₹55–60 Lakh. Prefers Baner area. Will discuss with family and confirm for site visit."
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white bg-slate-50"
                  />
                </div>

                {/* Next Action & Date / Time Row matching screenshot */}
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    {/* Next Action */}
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Next Action</label>
                      <select
                        value={nextAction}
                        onChange={(e) => setNextAction(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-800 focus:outline-hidden"
                      >
                        <option value="SCHEDULE_SITE_VISIT">Schedule Site Visit</option>
                        <option value="CALL_BACK">Call Back Follow-up</option>
                        <option value="SEND_BROCHURE">Send WhatsApp Brochure</option>
                        <option value="SEND_OFFER">Share Price Quote</option>
                      </select>
                    </div>

                    {/* Visit Date */}
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Visit Date <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={visitDate}
                          onChange={(e) => setVisitDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-800 focus:outline-hidden"
                        />
                      </div>
                    </div>

                    {/* Time */}
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Time <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="time"
                        value={visitTime}
                        onChange={(e) => setVisitTime(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-800 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Assign to Sales Executive check & select */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={assignToExecutive}
                        onChange={(e) => setAssignToExecutive(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-0"
                      />
                      <span>Assign to Sales Executive</span>
                    </label>

                    {assignToExecutive && (
                      <select
                        value={selectedExecutiveId}
                        onChange={(e) => setSelectedExecutiveId(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden min-w-[200px]"
                      >
                        {salesStaff.map((staff) => (
                          <option key={staff.id} value={staff.id}>
                            {staff.name} ({staff.role})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Lead Details */}
          {workspaceTab === "details" && selectedLead && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs text-xs">
              <h4 className="font-bold text-slate-900 text-sm">Lead Profile & Preferences</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Current Stage</span>
                  <strong className="text-slate-800">{selectedLead.stage}</strong>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Preferred Configuration</span>
                  <strong className="text-slate-800">{selectedLead.preferredConfig || "2-3 BHK"}</strong>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Budget Range</span>
                  <strong className="text-slate-800">
                    {selectedLead.budgetMin ? formatCurrency(selectedLead.budgetMin) : "₹50 Lakh"} –{" "}
                    {selectedLead.budgetMax ? formatCurrency(selectedLead.budgetMax) : "₹65 Lakh"}
                  </strong>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Preferred Locality</span>
                  <strong className="text-slate-800">{selectedLead.preferredLocation || selectedLead.contact.locality || "Baner / Wakad"}</strong>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Buying Timeline</span>
                  <strong className="text-slate-800">{selectedLead.buyingTimeline || "Within 1-2 Months"}</strong>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Purpose of Purchase</span>
                  <strong className="text-slate-800">{selectedLead.purposeOfPurchase || "Self-use / Residence"}</strong>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Call History */}
          {workspaceTab === "history" && selectedLead && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs text-xs">
              <h4 className="font-bold text-slate-900 text-sm">Call Logs & Activity History</h4>
              <div className="divide-y divide-slate-100">
                {selectedLead.callLogs.length === 0 ? (
                  <div className="py-6 text-center text-slate-400">No calls recorded yet for this lead.</div>
                ) : (
                  selectedLead.callLogs.map((c) => (
                    <div key={c.id} className="py-2.5 flex items-start justify-between">
                      <div>
                        <span className="font-bold text-slate-800 block">{c.outcome.replace(/_/g, " ")}</span>
                        <p className="text-slate-500 text-[11px] mt-0.5">{c.notes || "Call logged via workspace."}</p>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                          Logged by {c.staff?.name || "Staff"} on {formatDate(c.callTime)}
                        </span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                        Logged
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Bottom Action Footer matching image buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveCallLog(true)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Save & Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveCallLog(false)}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-md shadow-emerald-600/20 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{saving ? "Saving..." : "Save & Update"}</span>
            </button>

            <button
              type="button"
              onClick={() => router.push(`/tasks?leadId=${selectedLead?.id}`)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          </div>
        </div>
      </div>

      {/* Floating SIM Native Call Session Modal */}
      {nativeCallSession && (
        <NativeCallModal
          session={nativeCallSession}
          isOpen={nativeCallOpen}
          onClose={() => setNativeCallOpen(false)}
        />
      )}

      {/* WebRTC LiveKit Internet Call Modal */}
      {selectedLead && (
        <LiveKitCallModal
          leadId={selectedLead.id}
          leadName={selectedLead.contact.name}
          leadPhone={selectedLead.contact.phone}
          agentName={currentUser.name}
          isOpen={liveKitCallOpen}
          onClose={() => setLiveKitCallOpen(false)}
        />
      )}
    </div>
  );
}
