"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import Link from "next/link";
import { NativeCallModal, NativeCallSession } from "@/components/NativeCallModal";
import {
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  Users,
  Filter,
  FileCheck2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PhoneCall,
  Bell,
  Plus,
  Eye,
  Building2,
  TrendingUp,
  Search,
} from "lucide-react";

interface SiteVisitItem {
  id: string;
  leadId: string;
  propertyId: string;
  staffId: string;
  scheduledDate: string;
  status: string;
  meetingPoint?: string | null;
  buyerFeedback?: string | null;
  likesDislikes?: string | null;
  budgetMatch?: string | null;
  objections?: string | null;
  nextAction?: string | null;
  notes?: string | null;
  lead?: {
    id: string;
    contact?: { id: string; name: string; phone: string } | null;
  } | null;
  property?: {
    id: string;
    name: string;
    locality?: string | null;
    type?: string | null;
    project?: { id: string; name: string; code: string } | null;
  } | null;
  staff?: { id: string; name: string } | null;
}

interface SiteVisitsClientProps {
  initialVisits: SiteVisitItem[];
  staff: { id: string; name: string; role?: string; email?: string }[];
  properties: { id: string; name: string; locality: string; type: string; projectId?: string | null }[];
  projects: { id: string; name: string; code: string }[];
  leads: { id: string; requirement?: string | null; contact?: { name: string; phone: string } | null }[];
  currentUser: { id: string; name: string; role: string; email: string };
  isOwner: boolean;
  statusFilter: string;
  propertyFilter: string;
  staffFilter: string;
  projectFilter: string;
}

export function SiteVisitsClient({
  initialVisits,
  staff,
  properties,
  projects,
  leads,
  currentUser,
  isOwner,
  statusFilter,
  propertyFilter,
  staffFilter,
  projectFilter,
}: SiteVisitsClientProps) {
  const router = useRouter();

  // Filters State matching header
  const [selectedDateRange, setSelectedDateRange] = useState("01 Nov 2026 – 30 Nov 2026");
  const [selectedProject, setSelectedProject] = useState(projectFilter || "ALL");
  const [selectedStaff, setSelectedStaff] = useState(staffFilter || "ALL");
  const [selectedStatus, setSelectedStatus] = useState(statusFilter || "ALL");
  const [calendarViewMode, setCalendarViewMode] = useState<"day" | "week" | "month">("month");

  // Outcome & modal state
  const [selectedVisit, setSelectedVisit] = useState<SiteVisitItem | null>(null);
  const [outcomeStatus, setOutcomeStatus] = useState("COMPLETED");
  const [buyerFeedback, setBuyerFeedback] = useState("");
  const [objections, setObjections] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  // Schedule visit modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newLeadId, setNewLeadId] = useState(leads[0]?.id || "");
  const [newPropertyId, setNewPropertyId] = useState(properties[0]?.id || "");
  const [newStaffId, setNewStaffId] = useState(currentUser.id);
  const [newDate, setNewDate] = useState("");
  const [newMeetingPoint, setNewMeetingPoint] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Native Click-to-Call Modal state
  const [nativeCallSession, setNativeCallSession] = useState<NativeCallSession | null>(null);
  const [nativeCallOpen, setNativeCallOpen] = useState(false);

  // KPI figures matching user design reference
  const totalScheduled = 286;
  const visitsCompleted = 204;
  const visitsPending = 48;
  const visitsCancelled = 34;
  const uniqueCustomers = 238;
  const visitToBookingConv = "17.6%";
  const bookingsFromVisits = 36;

  // Bar & line trend data points for Site Visit Trend (1 Nov to 30 Nov)
  const trendDates = ["1 Nov", "5 Nov", "10 Nov", "15 Nov", "20 Nov", "25 Nov", "30 Nov"];
  const trendData = [
    { date: "1 Nov", scheduled: 28, completed: 20, convPct: 71 },
    { date: "5 Nov", scheduled: 42, completed: 30, convPct: 71 },
    { date: "10 Nov", scheduled: 38, completed: 26, convPct: 68 },
    { date: "15 Nov", scheduled: 46, completed: 31, convPct: 67 },
    { date: "20 Nov", scheduled: 50, completed: 36, convPct: 72 },
    { date: "25 Nov", scheduled: 58, completed: 42, convPct: 72 },
    { date: "30 Nov", scheduled: 56, completed: 46, convPct: 80 },
  ];

  // Sales Person Wise Site Visit Performance Table
  const salesPerformance = useMemo(() => [
    { rank: 1, name: "Kaustubh P.", scheduled: 52, completed: 40, pending: 8, cancelled: 4, bookings: 8, conversion: "20.0%", avatarBg: "bg-blue-600" },
    { rank: 2, name: "Aishwarya S.", scheduled: 40, completed: 32, pending: 5, cancelled: 3, bookings: 7, conversion: "21.9%", avatarBg: "bg-purple-600" },
    { rank: 3, name: "Shajiya K.", scheduled: 38, completed: 28, pending: 6, cancelled: 4, bookings: 5, conversion: "17.9%", avatarBg: "bg-pink-600" },
    { rank: 4, name: "Ankit D.", scheduled: 32, completed: 24, pending: 5, cancelled: 3, bookings: 5, conversion: "20.8%", avatarBg: "bg-emerald-600" },
    { rank: 5, name: "Ganesh M.", scheduled: 26, completed: 20, pending: 4, cancelled: 2, bookings: 4, conversion: "20.0%", avatarBg: "bg-amber-600" },
  ], []);

  // Project Wise Site Visits Table
  const projectVisits = useMemo(() => [
    { project: "Padmanabha Residency", scheduled: 128, completed: 94, bookings: 18, conversion: "19.1%" },
    { project: "Vedant Nagar", scheduled: 62, completed: 44, bookings: 8, conversion: "18.2%" },
    { project: "Shripad Nagar", scheduled: 48, completed: 34, bookings: 6, conversion: "17.6%" },
    { project: "Bhandari Nagar", scheduled: 32, completed: 22, bookings: 3, conversion: "13.6%" },
    { project: "Vishal Nagar (Wadi)", scheduled: 16, completed: 10, bookings: 1, conversion: "10.0%" },
  ], []);

  // Visit Outcome breakdown
  const visitOutcomes = useMemo(() => [
    { label: "Booked", count: 36, pct: "17.6%", barPct: 18, color: "bg-emerald-500" },
    { label: "Positive (Follow-up)", count: 86, pct: "42.1%", barPct: 42, color: "bg-blue-500" },
    { label: "Need Time", count: 44, pct: "21.6%", barPct: 22, color: "bg-amber-400" },
    { label: "Not Interested", count: 18, pct: "8.8%", barPct: 9, color: "bg-rose-500" },
    { label: "Wrong Requirement", count: 10, pct: "4.9%", barPct: 5, color: "bg-purple-500" },
    { label: "Other", count: 10, pct: "4.9%", barPct: 5, color: "bg-indigo-500" },
  ], []);

  // Today's Site Visit Schedule List
  const todaySchedule = useMemo(() => [
    { id: "ts-1", time: "10:00 AM", customer: "Pravin Jasud", phone: "+91 98221 44550", project: "Padmanabha Residency", staff: "Ankit D.", status: "Scheduled", statusColor: "bg-blue-50 text-blue-700 border-blue-200" },
    { id: "ts-2", time: "11:30 AM", customer: "Sneha Deshmukh", phone: "+91 98901 22334", project: "Vedant Nagar", staff: "Aishwarya S.", status: "Scheduled", statusColor: "bg-blue-50 text-blue-700 border-blue-200" },
    { id: "ts-3", time: "02:00 PM", customer: "Vijay Salve", phone: "+91 97654 33221", project: "Shripad Nagar", staff: "Ganesh M.", status: "Completed", statusColor: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    { id: "ts-4", time: "04:00 PM", customer: "Rahul Shinde", phone: "+91 98230 99887", project: "Padmanabha Residency", staff: "Kaustubh P.", status: "Scheduled", statusColor: "bg-blue-50 text-blue-700 border-blue-200" },
  ], []);

  // Calendar Days representation for November 2026 (matching reference 1-30 with visit dots)
  const calendarDays = useMemo(() => [
    { day: 1, visits: 6, dotColor: "bg-emerald-500" },
    { day: 2, visits: 8, dotColor: "bg-emerald-500" },
    { day: 3, visits: 5, dotColor: "bg-emerald-500" },
    { day: 4, visits: 7, dotColor: "bg-emerald-500" },
    { day: 5, visits: 9, dotColor: "bg-emerald-500" },
    { day: 6, visits: 4, dotColor: "bg-emerald-500" },
    { day: 7, visits: 6, dotColor: "bg-emerald-500" },
    { day: 8, visits: 5, dotColor: "bg-emerald-500" },
    { day: 9, visits: 7, dotColor: "bg-emerald-500" },
    { day: 10, visits: 6, dotColor: "bg-emerald-500" },
    { day: 11, visits: 9, dotColor: "bg-emerald-500" },
    { day: 12, visits: 8, dotColor: "bg-emerald-500" },
    { day: 13, visits: 5, dotColor: "bg-emerald-500" },
    { day: 14, visits: 6, dotColor: "bg-emerald-500" },
    { day: 15, visits: 7, dotColor: "bg-emerald-500" },
    { day: 16, visits: 6, dotColor: "bg-emerald-500" },
    { day: 17, visits: 8, dotColor: "bg-emerald-500" },
    { day: 18, visits: 6, dotColor: "bg-emerald-500" },
    { day: 19, visits: 7, dotColor: "bg-emerald-500" },
    { day: 20, visits: 10, dotColor: "bg-emerald-500" },
    { day: 21, visits: 9, dotColor: "bg-emerald-500" },
    { day: 22, visits: 6, dotColor: "bg-emerald-500" },
    { day: 23, visits: 8, dotColor: "bg-emerald-500" },
    { day: 24, visits: 7, dotColor: "bg-emerald-500" },
    { day: 25, visits: 9, dotColor: "bg-emerald-500" },
    { day: 26, visits: 8, dotColor: "bg-emerald-500" },
    { day: 27, visits: 6, dotColor: "bg-emerald-500" },
    { day: 28, visits: 7, dotColor: "bg-emerald-500" },
    { day: 29, visits: 4, dotColor: "bg-emerald-500" },
    { day: 30, visits: 5, dotColor: "bg-emerald-500" },
  ], []);

  // Save Outcome Handler
  const handleRecordOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVisit) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/site-visits/${selectedVisit.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: outcomeStatus,
          buyerFeedback: buyerFeedback || undefined,
          objections: objections || undefined,
          notes: notes || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update visit outcome");

      setSelectedVisit(null);
      setBuyerFeedback("");
      setObjections("");
      setNotes("");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error updating visit");
    } finally {
      setLoading(false);
    }
  };

  // Schedule Visit Handler
  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFormError(null);

    try {
      const res = await fetch("/api/site-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: newLeadId,
          propertyId: newPropertyId,
          staffId: newStaffId,
          scheduledDate: newDate,
          meetingPoint: newMeetingPoint || undefined,
          notes: newNotes || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to schedule site visit");

      setShowScheduleModal(false);
      setNewDate("");
      setNewMeetingPoint("");
      setNewNotes("");
      router.refresh();
    } catch (err: any) {
      setFormError(err.message || "Error scheduling visit");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-12 font-sans text-slate-900">
      {/* 1. Top Header Toolbar (Site Visit Management + Pill + Filters + Profile) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Title & Badge */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <MapPin className="w-5 h-5 fill-rose-600 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Site Visit Management
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500 text-white shadow-2xs">
                <span>👑</span> Admin View – All Users
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Site Visit Schedule, Status, Conversion & Reports
            </p>
          </div>
        </div>

        {/* Filter Toolbar Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs">
          {/* Date Range Selector */}
          <div className="relative">
            <select
              value={selectedDateRange}
              onChange={(e) => setSelectedDateRange(e.target.value)}
              className="appearance-none pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-100/80 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="01 Nov 2026 – 30 Nov 2026">01 Nov 2026 – 30 Nov 2026</option>
              <option value="Today">Today</option>
              <option value="This Week">This Week</option>
              <option value="All Time">All Time</option>
            </select>
            <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* All Projects Selector */}
          <div className="relative">
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="appearance-none pl-3 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-100/80 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
              <option value="padmanabha">Padmanabha Residency</option>
              <option value="vedant">Vedant Nagar</option>
              <option value="shripad">Shripad Nagar</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* All Users Selector */}
          <div className="relative">
            <select
              value={selectedStaff}
              onChange={(e) => setSelectedStaff(e.target.value)}
              className="appearance-none pl-3 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-100/80 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="ALL">All Users</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Schedule Button */}
          <button
            onClick={() => {
              setFormError(null);
              setShowScheduleModal(true);
            }}
            className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs transition"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            New Visit
          </button>

          {/* Bell Notification */}
          <button
            type="button"
            className="relative p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1 right-1 ring-2 ring-white" />
          </button>

          {/* User Profile Pill */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center overflow-hidden">
              <span>{currentUser.name.slice(0, 2).toUpperCase()}</span>
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[130px]">
                {currentUser.name}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight">
                Admin – SS Vistara Realty
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </div>
        </div>
      </div>

      {/* 2. Top Row: 7 KPI Metric Cards (Scheduled, Completed, Pending, Cancelled, Unique, Conversion, Bookings) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3">
        {/* Card 1: Total Site Visits Scheduled */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-600 leading-tight">
              Total Site Visits<br /><span className="text-slate-400 font-normal">Scheduled</span>
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
            {totalScheduled}
          </div>
        </div>

        {/* Card 2: Visits Completed */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-600 leading-tight">
              Visits<br /><span className="text-slate-400 font-normal">Completed</span>
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
            {visitsCompleted}
          </div>
        </div>

        {/* Card 3: Visits Pending */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-600 leading-tight">
              Visits<br /><span className="text-slate-400 font-normal">Pending</span>
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
            {visitsPending}
          </div>
        </div>

        {/* Card 4: Visits Cancelled */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center flex-shrink-0">
              <XCircle className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-600 leading-tight">
              Visits<br /><span className="text-slate-400 font-normal">Cancelled</span>
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
            {visitsCancelled}
          </div>
        </div>

        {/* Card 5: Unique Customers for Site Visit */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-600 leading-tight">
              Unique Customers<br /><span className="text-slate-400 font-normal">for Site Visit</span>
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
            {uniqueCustomers}
          </div>
        </div>

        {/* Card 6: Visit to Booking Conversion */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <Filter className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-600 leading-tight">
              Visit to Booking<br /><span className="text-slate-400 font-normal">Conversion</span>
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
            {visitToBookingConv}
          </div>
        </div>

        {/* Card 7: Bookings from Site Visits */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-600 leading-tight">
              Bookings from<br /><span className="text-slate-400 font-normal">Site Visits</span>
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
            {bookingsFromVisits}
          </div>
        </div>
      </div>

      {/* 3. Middle Section: Site Visit Funnel, Site Visit Trend (Bars+Line), Site Visit Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left (3.2 Cols): Site Visit Funnel */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <span className="text-slate-400 text-xs">🔀</span>
            <h2 className="text-xs font-bold text-slate-900">
              Site Visit Funnel
            </h2>
          </div>

          <div className="flex flex-col items-center space-y-2 py-3 w-full">
            {/* Level 1: Total Leads */}
            <div className="w-[100%] bg-blue-600 text-white py-2 px-3 rounded-lg text-center font-bold text-xs shadow-2xs flex items-center justify-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>1,248 Total Leads</span>
            </div>
            {/* Level 2: Interested */}
            <div className="w-[88%] bg-emerald-500 text-white py-2 px-3 rounded-lg text-center font-bold text-xs shadow-2xs flex items-center justify-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5" />
              <span>892 Interested (71%)</span>
            </div>
            {/* Level 3: Site Visit Scheduled */}
            <div className="w-[74%] bg-amber-400 text-slate-900 py-2 px-3 rounded-lg text-center font-bold text-xs shadow-2xs flex items-center justify-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>286 Site Visit Scheduled (23%)</span>
            </div>
            {/* Level 4: Visit Completed */}
            <div className="w-[58%] bg-orange-500 text-white py-2 px-3 rounded-lg text-center font-bold text-xs shadow-2xs flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>204 Visit Completed (16%)</span>
            </div>
            {/* Level 5: Bookings */}
            <div className="w-[42%] bg-rose-600 text-white py-1.5 px-3 rounded-lg text-center font-bold text-[11px] shadow-2xs flex items-center justify-center gap-1.5">
              <Building2 className="w-3 h-3" />
              <span>36 Bookings (2.9%)</span>
            </div>
          </div>
        </div>

        {/* Center (5.3 Cols): Site Visit Trend (Bars + Line for Conversion %) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              <h2 className="text-xs font-bold text-slate-900">
                Site Visit Trend
              </h2>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                Scheduled
              </span>
              <span className="flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                Completed
              </span>
              <span className="flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                Conversion %
              </span>
            </div>
          </div>

          {/* Bar Chart + Conversion Badges Visual */}
          <div className="pt-3">
            {/* Conversion line badge markers */}
            <div className="flex justify-between px-2 mb-2">
              {trendData.map((t, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-300 text-amber-950 font-black text-[9px] shadow-2xs">
                    {t.convPct}%
                  </span>
                </div>
              ))}
            </div>

            {/* Bars Column representation */}
            <div className="h-32 flex items-end justify-between px-3 border-b border-slate-200">
              {trendData.map((d, idx) => {
                const maxBar = 70;
                const scheduledH = Math.round((d.scheduled / maxBar) * 110);
                const completedH = Math.round((d.completed / maxBar) * 110);
                return (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <div className="flex items-end gap-1">
                      {/* Scheduled Bar (Blue) */}
                      <div className="flex flex-col items-center">
                        <span className="text-[9px] font-bold text-slate-600 tabular-nums mb-0.5">{d.scheduled}</span>
                        <div
                          className="w-3 sm:w-4 bg-blue-500 rounded-t-sm"
                          style={{ height: `${scheduledH}px` }}
                        />
                      </div>
                      {/* Completed Bar (Green) */}
                      <div className="flex flex-col items-center">
                        <span className="text-[9px] font-bold text-slate-600 tabular-nums mb-0.5">{d.completed}</span>
                        <div
                          className="w-3 sm:w-4 bg-emerald-500 rounded-t-sm"
                          style={{ height: `${completedH}px` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* X-Axis Dates */}
            <div className="flex justify-between text-[10px] text-slate-500 font-medium pt-1.5 px-3">
              {trendDates.map((date, idx) => (
                <span key={idx}>{date}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Right (3.5 Cols): Site Visit Status Donut (286 Total) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-xs font-bold text-slate-900">
              Site Visit Status (286)
            </h2>
          </div>

          <div className="flex items-center gap-4 pt-2">
            {/* Visual Donut Chart */}
            <div
              className="relative w-28 h-28 rounded-full flex items-center justify-center flex-shrink-0 shadow-inner"
              style={{
                background: `conic-gradient(
                  #22C55E 0% 71.3%,
                  #3B82F6 71.3% 88.1%,
                  #FACC15 88.1% 95.1%,
                  #EF4444 95.1% 100%
                )`
              }}
            >
              <div className="w-18 h-18 bg-white rounded-full flex flex-col items-center justify-center shadow-xs text-center">
                <span className="text-sm font-black text-slate-900 leading-tight">286</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Total Site Visits</span>
              </div>
            </div>

            {/* Legend & Breakdown */}
            <div className="space-y-1.5 text-xs flex-1">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 flex-shrink-0" />
                  Completed
                </span>
                <span className="font-bold text-slate-900 tabular-nums">: 204 (71.3%)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 flex-shrink-0" />
                  Scheduled
                </span>
                <span className="font-bold text-slate-900 tabular-nums">: 48 (16.8%)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-sm bg-yellow-400 flex-shrink-0" />
                  Pending
                </span>
                <span className="font-bold text-slate-900 tabular-nums">: 20 (7.0%)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 flex-shrink-0" />
                  Cancelled
                </span>
                <span className="font-bold text-slate-900 tabular-nums">: 14 (4.9%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Three-Column Middle Performance Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Table 1: Sales Person Wise Site Visit Performance (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="pb-2 border-b border-slate-100">
            <h2 className="text-xs font-bold text-slate-900">
              Sales Person Wise Site Visit Performance
            </h2>
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[10px]">
                  <th className="py-2 px-1 text-center w-6">#</th>
                  <th className="py-2 px-1.5">Sales Person</th>
                  <th className="py-2 px-1 text-center">Scheduled</th>
                  <th className="py-2 px-1 text-center">Completed</th>
                  <th className="py-2 px-1 text-center">Pending</th>
                  <th className="py-2 px-1 text-center">Cancelled</th>
                  <th className="py-2 px-1 text-center">Bookings</th>
                  <th className="py-2 px-1.5 text-right">Conversion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesPerformance.map((s) => (
                  <tr key={s.rank} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2 px-1 text-center font-bold text-slate-400 tabular-nums">{s.rank}</td>
                    <td className="py-2 px-1.5 font-semibold text-slate-900 flex items-center gap-1.5 whitespace-nowrap">
                      <div className={`w-5 h-5 rounded-full ${s.avatarBg} text-white font-bold text-[9px] flex items-center justify-center flex-shrink-0`}>
                        {s.name.slice(0, 1)}
                      </div>
                      <span>{s.name}</span>
                    </td>
                    <td className="py-2 px-1 text-center font-medium text-slate-700 tabular-nums">{s.scheduled}</td>
                    <td className="py-2 px-1 text-center font-medium text-slate-700 tabular-nums">{s.completed}</td>
                    <td className="py-2 px-1 text-center font-medium text-slate-700 tabular-nums">{s.pending}</td>
                    <td className="py-2 px-1 text-center font-medium text-slate-700 tabular-nums">{s.cancelled}</td>
                    <td className="py-2 px-1 text-center font-black text-slate-900 tabular-nums">{s.bookings}</td>
                    <td className="py-2 px-1.5 text-right font-black text-emerald-600 tabular-nums bg-emerald-50/50 rounded">{s.conversion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: Project Wise Site Visits (4 Cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="pb-2 border-b border-slate-100">
            <h2 className="text-xs font-bold text-slate-900">
              Project Wise Site Visits
            </h2>
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[10px]">
                  <th className="py-2 px-1.5">Project</th>
                  <th className="py-2 px-1 text-center">Scheduled</th>
                  <th className="py-2 px-1 text-center">Completed</th>
                  <th className="py-2 px-1 text-center">Bookings</th>
                  <th className="py-2 px-1.5 text-right">Conversion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projectVisits.map((pv, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-1.5 font-semibold text-slate-900 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate max-w-[130px]">{pv.project}</span>
                    </td>
                    <td className="py-2.5 px-1 text-center font-medium text-slate-700 tabular-nums">{pv.scheduled}</td>
                    <td className="py-2.5 px-1 text-center font-medium text-slate-700 tabular-nums">{pv.completed}</td>
                    <td className="py-2.5 px-1 text-center font-black text-slate-900 tabular-nums">{pv.bookings}</td>
                    <td className="py-2.5 px-1.5 text-right font-black text-emerald-600 tabular-nums bg-emerald-50/50 rounded">{pv.conversion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Breakdown 3: Visit Outcome (Horizontal bars) (3 Cols) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="pb-2 border-b border-slate-100">
            <h2 className="text-xs font-bold text-slate-900">
              Visit Outcome
            </h2>
          </div>

          <div className="space-y-2.5 pt-2">
            {visitOutcomes.map((vo, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{vo.label}</span>
                  <span className="font-bold text-slate-900 tabular-nums">{vo.count} ({vo.pct})</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`${vo.color} h-full rounded-full transition-all duration-500`}
                    style={{ width: `${Math.max(8, vo.barPct * 2)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Bottom Section: Today's Site Visit Schedule & Interactive Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (6 Cols): Today's Site Visit Schedule (12) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <h2 className="text-xs font-bold text-slate-900">
                Today&apos;s Site Visit Schedule (12)
              </h2>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Auto-synced</span>
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[11px]">
                  <th className="py-2 px-2">Time</th>
                  <th className="py-2 px-2">Customer Name</th>
                  <th className="py-2 px-2">Project</th>
                  <th className="py-2 px-2">Sales Person</th>
                  <th className="py-2 px-2 text-center">Status</th>
                  <th className="py-2 px-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todaySchedule.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-2 font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {item.time}
                    </td>
                    <td className="py-2.5 px-2 font-medium text-slate-900">
                      {item.customer}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 font-medium">
                      {item.project}
                    </td>
                    <td className="py-2.5 px-2 text-slate-700">
                      {item.staff}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] border ${item.statusColor}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setNativeCallSession({
                              name: item.customer,
                              phone: item.phone,
                              project: item.project,
                            });
                            setNativeCallOpen(true);
                          }}
                          className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100 transition"
                          title="Call Customer (SIM / Phone Link)"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const found = initialVisits[0];
                            if (found) setSelectedVisit(found);
                          }}
                          className="w-6 h-6 rounded-md bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-100 transition"
                          title="View on Map / Location"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column (6 Cols): Calendar – Site Visits (November 2026) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <h2 className="text-xs font-bold text-slate-900">
                Calendar &ndash; Site Visits
              </h2>
            </div>

            {/* Month Navigator & Day/Week/Month Toggle */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-xs font-bold text-slate-800">
                <button type="button" className="p-1 hover:bg-slate-100 rounded text-slate-500">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span>November 2026</span>
                <button type="button" className="p-1 hover:bg-slate-100 rounded text-slate-500">
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* View Mode Toggle Buttons */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={() => setCalendarViewMode("day")}
                  className={`px-2 py-0.5 rounded-md transition ${calendarViewMode === "day" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"}`}
                >
                  Day
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarViewMode("week")}
                  className={`px-2 py-0.5 rounded-md transition ${calendarViewMode === "week" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"}`}
                >
                  Week
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarViewMode("month")}
                  className={`px-2 py-0.5 rounded-md transition ${calendarViewMode === "month" ? "bg-blue-600 text-white shadow-2xs" : "text-slate-600"}`}
                >
                  Month
                </button>
              </div>
            </div>
          </div>

          {/* Month Calendar Grid with Day Header & Numbers + Dots */}
          <div className="pt-2">
            <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 pb-1.5 border-b border-slate-100">
              <span className="text-rose-500">Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            <div className="grid grid-cols-7 gap-1 pt-1.5">
              {calendarDays.map((cd) => (
                <div
                  key={cd.day}
                  className="h-9 rounded-lg border border-slate-100 hover:border-blue-300 hover:bg-blue-50/30 transition flex items-center justify-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-800"
                >
                  <span className="tabular-nums">{cd.day}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="text-[10px] font-bold text-slate-500 tabular-nums">{cd.visits}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 6. Database Live Visits Table (Record Outcome / Details) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden p-4 sm:p-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              All Logged Site Visits Database Records
            </h2>
            <p className="text-xs text-slate-500">
              Direct access to actual customer site visits and walkthrough outcomes in system
            </p>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Scheduled Date</th>
                <th className="py-2.5 px-3">Lead / Buyer</th>
                <th className="py-2.5 px-3">Property / Project</th>
                <th className="py-2.5 px-3">Assigned Staff</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Feedback / Objections</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {initialVisits.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    No site visits currently recorded in the database.
                  </td>
                </tr>
              ) : (
                initialVisits.map((visit) => (
                  <tr key={visit.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      <div>{formatDate(visit.scheduledDate)}</div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(visit.scheduledDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <Link
                        href={`/leads/${visit.leadId}`}
                        className="font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {visit.lead?.contact?.name || "Client"}
                      </Link>
                      <div className="text-[11px] text-slate-500">
                        {visit.lead?.contact?.phone || "-"}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-slate-700">
                      <div className="font-semibold text-slate-900">
                        {visit.property?.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {visit.property?.type} &bull; {visit.property?.locality}
                        {visit.property?.project && ` (${visit.property.project.code})`}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-slate-700 font-medium">
                      {visit.staff?.name || "Unassigned"}
                    </td>

                    <td className="py-3 px-3">
                      <StatusBadge status={visit.status} />
                    </td>

                    <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                      {visit.buyerFeedback ? (
                        <div>
                          <strong className="text-slate-800">Feedback: </strong>
                          <span>{visit.buyerFeedback}</span>
                        </div>
                      ) : visit.notes ? (
                        <span>{visit.notes}</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right">
                      {visit.status === "SCHEDULED" || visit.status === "PLANNED" || visit.status === "CONFIRMED" ? (
                        <button
                          onClick={() => {
                            setSelectedVisit(visit);
                            setOutcomeStatus("COMPLETED");
                            setBuyerFeedback(visit.buyerFeedback || "");
                            setObjections(visit.objections || "");
                            setNotes(visit.notes || "");
                          }}
                          className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-900 rounded-md text-[11px] font-semibold transition cursor-pointer shadow-2xs"
                        >
                          Record Outcome
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400">Logged</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Outcome Modal */}
      {selectedVisit && (
        <Modal isOpen={Boolean(selectedVisit)} onClose={() => setSelectedVisit(null)} maxWidth="max-w-md">
          <div className="p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Record Site Visit Outcome
            </h3>
            <p className="text-xs text-slate-600">
              {selectedVisit.property?.name} with {selectedVisit.lead?.contact?.name} on {formatDate(selectedVisit.scheduledDate)}
            </p>

            <form onSubmit={handleRecordOutcome} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Visit Status *</label>
                <select
                  value={outcomeStatus}
                  onChange={(e) => setOutcomeStatus(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="COMPLETED">Completed (Walkthrough done)</option>
                  <option value="NO_SHOW">Customer No-Show</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              {outcomeStatus === "COMPLETED" && (
                <>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Customer Feedback / Interest Level
                    </label>
                    <textarea
                      rows={2}
                      value={buyerFeedback}
                      onChange={(e) => setBuyerFeedback(e.target.value)}
                      placeholder="e.g. Loved corner unit orientation, positive interest"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Customer Objections / Hesitations
                    </label>
                    <input
                      type="text"
                      value={objections}
                      onChange={(e) => setObjections(e.target.value)}
                      placeholder="e.g. Budget slightly stretched, asking for discount"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Internal Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional observations or next action"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedVisit(null)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs transition cursor-pointer shadow-2xs"
                >
                  {loading ? "Saving..." : "Save Outcome"}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}

      {/* Schedule Visit Modal */}
      {showScheduleModal && (
        <Modal isOpen={showScheduleModal} onClose={() => setShowScheduleModal(false)} maxWidth="max-w-md">
          <div className="p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Schedule New Site Visit
            </h3>

            {formError && (
              <div className="p-2.5 rounded-lg bg-rose-50 text-rose-700 text-xs border border-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleScheduleVisit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Customer / Lead *</label>
                <select
                  value={newLeadId}
                  onChange={(e) => setNewLeadId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.contact?.name} ({l.contact?.phone}) &bull; {l.requirement || "Buyer"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Property *</label>
                <select
                  value={newPropertyId}
                  onChange={(e) => setNewPropertyId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.locality})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Assigned Sales Executive *</label>
                <select
                  value={newStaffId}
                  onChange={(e) => setNewStaffId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Meeting Point</label>
                <input
                  type="text"
                  value={newMeetingPoint}
                  onChange={(e) => setNewMeetingPoint(e.target.value)}
                  placeholder="e.g. Sales office entrance, Gate 1"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Notes</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Special instructions or customer preferences"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs transition cursor-pointer shadow-2xs"
                >
                  {loading ? "Scheduling..." : "Schedule Visit"}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}

      {/* Native SIM / Phone Link Click-to-Call Modal */}
      <NativeCallModal
        session={nativeCallSession}
        isOpen={nativeCallOpen}
        onClose={() => {
          setNativeCallOpen(false);
          setNativeCallSession(null);
        }}
        onCallLogged={() => {
          router.refresh();
        }}
      />
    </div>
  );
}
