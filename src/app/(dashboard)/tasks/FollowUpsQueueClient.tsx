"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { Modal } from "@/components/Modal";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  Building2,
  PhoneCall,
  FileCheck2,
  ChevronDown,
  Bell,
  Plus,
  MessageSquare,
  FileText,
  Mail,
  Edit2,
  Check,
  Send,
  MoreVertical,
  Search,
} from "lucide-react";

interface FollowUpItem {
  id: string;
  leadId?: string | null;
  assignedToId: string;
  dueDate: string;
  actionType: string;
  description: string;
  status: string;
  outcomeNotes?: string | null;
  assignedTo?: { id: string; name: string } | null;
  lead?: {
    id: string;
    contact?: { id: string; name: string; phone: string } | null;
    propertyInterests?: { property: { name: string } }[];
  } | null;
}

interface FollowUpsQueueClientProps {
  followUps: FollowUpItem[];
  staff: { id: string; name: string }[];
  currentUser: { id: string; name: string; role?: string };
  currentView: string;
  statusFilter: string;
  actionFilter: string;
}

export function FollowUpsQueueClient({
  followUps,
  staff,
  currentUser,
  currentView,
  statusFilter,
  actionFilter,
}: FollowUpsQueueClientProps) {
  const router = useRouter();

  // Filters State
  const [selectedDateRange, setSelectedDateRange] = useState("01 Nov 2026 – 30 Nov 2026");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedStaff, setSelectedStaff] = useState("ALL");
  const [activeTab, setActiveTab] = useState<"all" | "my" | "today" | "overdue" | "completed" | "comms">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Create Follow-up form state
  const [clientName, setClientName] = useState("Vikram Malhotra - 98190 77889");
  const [taskType, setTaskType] = useState("Call");
  const [taskTitle, setTaskTitle] = useState("Loan sanction documents collect करणे");
  const [dueDate, setDueDate] = useState("2026-10-23");
  const [dueTime, setDueTime] = useState("11:00 AM");
  const [assignee, setAssignee] = useState(staff[0]?.id || currentUser.id);

  // Table items list matching reference layout
  const followUpRows = useMemo(() => [
    {
      id: "f-1",
      sr: 1,
      client: "Vikram Malhotra",
      phone: "+91 98190 77889",
      project: "Flat 102 | Project: Horizon Heights",
      task: "Loan sanction documents collect करणे",
      taskType: "Document Collection",
      date: "23 Oct 2026",
      time: "11:00 AM",
      assignee: "Amit Verma",
      status: "Pending",
      statusBadge: "bg-amber-50 text-amber-800 border-amber-200",
      commsStatus: "Sent",
      commsTime: "20 Oct, 10:05 AM",
      commsDelivered: true,
    },
    {
      id: "f-2",
      sr: 2,
      client: "Rahul Joshi",
      phone: "+91 98221 44332",
      project: "Flat 101 | Project: Horizon Heights",
      task: "Site Visit आयोजित करणे",
      taskType: "Site Visit",
      date: "23 Oct 2026",
      time: "03:00 PM",
      assignee: "Amit Verma",
      status: "Pending",
      statusBadge: "bg-amber-50 text-amber-800 border-amber-200",
      commsStatus: "Sent",
      commsTime: "20 Oct, 12:15 PM",
      commsDelivered: true,
    },
    {
      id: "f-3",
      sr: 3,
      client: "Sunil Deshmukh",
      phone: "+91 97672 33445",
      project: "2 BHK | Project: Padmanabha",
      task: "Price negotiation चर्चा करणे",
      taskType: "Call",
      date: "20 Oct 2026",
      time: "05:00 PM",
      assignee: "Amit Verma",
      status: "Completed",
      statusBadge: "bg-emerald-50 text-emerald-800 border-emerald-200",
      commsStatus: "Sent",
      commsTime: "20 Oct, 04:22 PM",
      commsDelivered: true,
    },
    {
      id: "f-4",
      sr: 4,
      client: "Ratnakar Phulari",
      phone: "+91 98815 47440",
      project: "3 BHK | Project: Padmanabha",
      task: "Follow-up: Final 2nd Floor Status",
      taskType: "Call / Follow-up",
      date: "07 Nov 2026",
      time: "10:00 AM",
      assignee: "Shivani K.",
      status: "Due Today",
      statusBadge: "bg-blue-50 text-blue-800 border-blue-200",
      commsStatus: "Sent",
      commsTime: "07 Nov, 09:15 AM",
      commsDelivered: true,
    },
    {
      id: "f-5",
      sr: 5,
      client: "Ramesh Suryakar",
      phone: "+91 72767 61173",
      project: "2 BHK | Project: Shruti",
      task: "Requirement confirm करणे",
      taskType: "Requirement",
      date: "07 Nov 2026",
      time: "04:00 PM",
      assignee: "Kaustubh P.",
      status: "Overdue",
      statusBadge: "bg-rose-50 text-rose-800 border-rose-200",
      commsStatus: "Not Sent",
      commsTime: "-",
      commsDelivered: false,
    },
  ], []);

  return (
    <div className="space-y-4 pb-12 font-sans text-slate-900">
      {/* 1. Header Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Follow-ups & Tasks
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500 text-white shadow-2xs">
                <span>👑</span> Admin View &ndash; All Users
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Sales Follow-ups, Site Visits, Document Tasks & Reminders
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs">
          <div className="relative">
            <select
              value={selectedDateRange}
              onChange={(e) => setSelectedDateRange(e.target.value)}
              className="appearance-none pl-3 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-100/80 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="01 Nov 2026 – 30 Nov 2026">01 Nov 2026 &ndash; 30 Nov 2026</option>
              <option value="Today">Today</option>
              <option value="This Week">This Week</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="appearance-none pl-3 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-100/80 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="ALL">All Projects</option>
              <option value="padmanabha">Padmanabha Residency</option>
              <option value="horizon">Horizon Heights</option>
              <option value="vedant">Vedant Nagar</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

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

          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center">
              <span>SM</span>
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-slate-900 leading-tight">Shailesh N Mukhedkar</div>
              <div className="text-[10px] text-slate-500 leading-tight">Admin &ndash; SS Vistara Realty</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top Row: 8 KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5">
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            Total Follow-ups
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">1,248</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5">
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Completed
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">
            892 <span className="text-xs text-emerald-600 font-bold">(71%)</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5">
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Due Today
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">126</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5">
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            Overdue
          </div>
          <div className="text-xl font-black text-rose-600 tabular-nums">82</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5">
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            Upcoming (Next 7)
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">248</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5">
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-purple-600" />
            Site Visit Follow-ups
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">68</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5">
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <FileCheck2 className="w-3.5 h-3.5 text-blue-600" />
            Document Tasks
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">32</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5">
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            Client Msgs Sent
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">
            1,176 <span className="text-[10px] text-slate-500 font-normal">Delivered (96%)</span>
          </div>
        </div>
      </div>

      {/* 3. Main Split View: Left (Tasks Filter & Table) + Right (Today's Reminder & Notifications) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (9 Cols): Tabs, Filter Bar, and Follow-ups Table */}
        <div className="lg:col-span-9 space-y-3">
          {/* Tabs Navigation */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap ${
                activeTab === "all"
                  ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              All Follow-ups (1,248)
            </button>
            <button
              onClick={() => setActiveTab("my")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap ${
                activeTab === "my"
                  ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              My Follow-ups (My Tasks)
            </button>
            <button
              onClick={() => setActiveTab("today")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap ${
                activeTab === "today"
                  ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Today&apos;s Tasks (126)
            </button>
            <button
              onClick={() => setActiveTab("overdue")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap ${
                activeTab === "overdue"
                  ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                  : "bg-white text-rose-600 border-slate-200 hover:bg-rose-50"
              }`}
            >
              Overdue (248)
            </button>
            <button
              onClick={() => setActiveTab("completed")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap ${
                activeTab === "completed"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Completed (892)
            </button>
            <button
              onClick={() => setActiveTab("comms")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap flex items-center gap-1 ${
                activeTab === "comms"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                  : "bg-white text-emerald-700 border-slate-200 hover:bg-emerald-50"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Client Communication (5)</span>
            </button>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[200px] flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Name, Mobile, Project, Task..."
                  className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <select className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium">
                <option>Task Type : All</option>
                <option>Call</option>
                <option>Site Visit</option>
                <option>Document Collection</option>
              </select>

              <select className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium">
                <option>Status : All</option>
                <option>Pending</option>
                <option>Completed</option>
                <option>Overdue</option>
              </select>
            </div>

            <button
              type="button"
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-2xs flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Follow-up / Task</span>
            </button>
          </div>

          {/* Follow-ups Table */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[11px]">
                    <th className="py-2.5 px-2 text-center w-6"><input type="checkbox" /></th>
                    <th className="py-2.5 px-1 text-center w-6">#</th>
                    <th className="py-2.5 px-2">Lead / Client Details</th>
                    <th className="py-2.5 px-2">Task / Follow-up (कार्य)</th>
                    <th className="py-2.5 px-2">Due Date & Time</th>
                    <th className="py-2.5 px-2">Assigned To</th>
                    <th className="py-2.5 px-2 text-center">Status</th>
                    <th className="py-2.5 px-2">Client Follow-up (WhatsApp/SMS)</th>
                    <th className="py-2.5 px-2 text-center">Next Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {followUpRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-2 text-center"><input type="checkbox" /></td>
                      <td className="py-2.5 px-1 text-center font-bold text-slate-400 tabular-nums">{row.sr}</td>
                      <td className="py-2.5 px-2">
                        <div className="font-bold text-slate-900">{row.client}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <PhoneCall className="w-3 h-3 text-slate-400" />
                          <span>{row.phone}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">{row.project}</div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-semibold text-slate-800">{row.task}</div>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200/60 inline-block mt-0.5">
                          {row.taskType}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{row.date}</div>
                        <div className="text-[11px] text-slate-500">{row.time}</div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap font-medium text-slate-700">
                        {row.assignee}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] border ${row.statusBadge}`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-[11px]">
                        <div className="flex items-center gap-1 text-emerald-700 font-semibold">
                          <MessageSquare className="w-3 h-3 text-emerald-600" />
                          <span>{row.commsStatus}</span>
                        </div>
                        <div className="text-[10px] text-slate-500">{row.commsTime} {row.commsDelivered && <span className="text-blue-600">✓✓ Delivered</span>}</div>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-400">
                          <a href={`tel:${row.phone}`} className="p-1 hover:text-emerald-600"><PhoneCall className="w-3.5 h-3.5" /></a>
                          <button type="button" className="p-1 hover:text-emerald-600"><MessageSquare className="w-3.5 h-3.5" /></button>
                          <button type="button" className="p-1 hover:text-blue-600"><Edit2 className="w-3.5 h-3.5" /></button>
                          <button type="button" className="p-1 hover:text-slate-700"><MoreVertical className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (3 Cols): Today's Reminder & Notifications */}
        <div className="lg:col-span-3 space-y-3.5">
          {/* Today's Reminder Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Calendar className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900">
                Today&apos;s Reminder (126)
              </h3>
            </div>

            <div className="space-y-3 pt-3 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-black text-amber-700 bg-amber-100/70 px-1.5 py-0.5 rounded">
                  11:00 AM
                </span>
                <div className="font-bold text-slate-900 mt-1">Vikram Malhotra</div>
                <div className="text-[11px] text-slate-500">Document Collection</div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-black text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded">
                  03:00 PM
                </span>
                <div className="font-bold text-slate-900 mt-1">Rahul Joshi</div>
                <div className="text-[11px] text-slate-500">Site Visit</div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-black text-rose-700 bg-rose-100/70 px-1.5 py-0.5 rounded">
                  04:00 PM
                </span>
                <div className="font-bold text-slate-900 mt-1">Ramesh Suryakar</div>
                <div className="text-[11px] text-slate-500">Requirement Confirm</div>
              </div>
            </div>
          </div>

          {/* Notifications Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-slate-700" />
                <h3 className="text-xs font-bold text-slate-900">Notifications</h3>
              </div>
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-bold text-[9px] flex items-center justify-center">
                12
              </span>
            </div>

            <div className="space-y-2.5 pt-3 text-xs">
              <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-100">
                <div className="flex items-center justify-between font-bold text-emerald-900 text-[11px]">
                  <span>WhatsApp Sent (10)</span>
                  <span className="text-[9px] text-slate-400 font-normal">2 min ago</span>
                </div>
                <div className="text-[10px] text-emerald-800">10 follow-up messages sent.</div>
              </div>

              <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100">
                <div className="flex items-center justify-between font-bold text-blue-900 text-[11px]">
                  <span>Follow-up Due (6)</span>
                  <span className="text-[9px] text-slate-400 font-normal">15 min ago</span>
                </div>
                <div className="text-[10px] text-blue-800">6 follow-ups due today.</div>
              </div>

              <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-100">
                <div className="flex items-center justify-between font-bold text-amber-900 text-[11px]">
                  <span>Overdue Tasks (4)</span>
                  <span className="text-[9px] text-slate-400 font-normal">30 min ago</span>
                </div>
                <div className="text-[10px] text-amber-800">4 follow-ups are overdue.</div>
              </div>

              <div className="p-2 rounded-lg bg-indigo-50/70 border border-indigo-100">
                <div className="flex items-center justify-between font-bold text-indigo-900 text-[11px]">
                  <span>Site Visit Tomorrow (3)</span>
                  <span className="text-[9px] text-slate-400 font-normal">45 min ago</span>
                </div>
                <div className="text-[10px] text-indigo-800">3 site visits scheduled.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom 4-Card Module Row (Add Follow-up Form, Reminder Popup, WhatsApp Auto Message, Status Timeline) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Module 1: Add Follow-up / Task */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              Add Follow-up / Task
            </h3>
          </div>
          <div className="space-y-2 pt-2 text-xs">
            <div>
              <label className="text-[10px] font-bold text-slate-500">Client / Lead *</label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500">Task Title *</label>
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                className="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500">Due Date *</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Due Time *</label>
                <input
                  type="text"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1 text-[10px]">
              <label className="flex items-center gap-1"><input type="checkbox" defaultChecked /> App Notif</label>
              <label className="flex items-center gap-1"><input type="checkbox" defaultChecked /> WhatsApp</label>
              <label className="flex items-center gap-1"><input type="checkbox" /> SMS</label>
            </div>
            <button
              type="button"
              onClick={() => alert("Task Saved Successfully!")}
              className="w-full py-1.5 mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-2xs transition"
            >
              Save Task
            </button>
          </div>
        </div>

        {/* Module 2: Follow-up Reminder (User Pop-up) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <Bell className="w-3.5 h-3.5 text-amber-500" />
            <h3 className="text-xs font-bold text-slate-900">
              Follow-up Reminder <span className="font-normal text-slate-400">(User Pop-up)</span>
            </h3>
          </div>
          <div className="py-3 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 font-bold mx-auto flex items-center justify-center">
              VM
            </div>
            <div className="font-bold text-slate-900 text-sm">Vikram Malhotra</div>
            <p className="text-[11px] text-slate-600">Loan sanction documents collect करणे</p>
            <div className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-900 font-semibold text-xs border border-amber-200">
              Due: 23 Oct 2026 &bull; 11:00 AM
            </div>
          </div>
          <div className="flex gap-2 pt-2 border-t border-slate-100 text-xs">
            <button
              type="button"
              onClick={() => alert("Reminder snoozed for 30 minutes")}
              className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-[11px]"
            >
              Snooze (30 min)
            </button>
            <Link
              href="/leads"
              className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-center text-[11px] shadow-2xs"
            >
              Open Lead
            </Link>
          </div>
        </div>

        {/* Module 3: WhatsApp Follow-up to Client (Auto Message) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-900">
              WhatsApp Follow-up to Client <span className="font-normal text-slate-400">(Auto Message)</span>
            </h3>
          </div>
          <div className="bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100 space-y-1.5 text-[11px] text-slate-800 my-2">
            <p className="font-bold">नमस्कार Vikram Malhotra जी,</p>
            <p className="leading-relaxed">
              आपल्या Flat 102 &ndash; Horizon Heights संदर्भात, आपल्याशी ठरल्याप्रमाणे Loan sanction documents संदर्भातील माहिती कृपया पाठवावी.
            </p>
            <div className="text-[10px] text-slate-500 pt-1">
              Follow-up Date: 23 Oct 2026 &bull; Time: 11:00 AM
            </div>
            <div className="flex justify-between items-end pt-1">
              <span className="font-bold text-[10px]">SS Vistara Realty</span>
              <span className="text-[9px] text-slate-400">10:05 AM ✓✓</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => alert("WhatsApp message queued!")}
            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-2xs flex items-center justify-center gap-1.5"
          >
            <Send className="w-3 h-3" />
            <span>Send WhatsApp Now</span>
          </button>
        </div>

        {/* Module 4: Client Follow-up Status (in Lead) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-900">
              Client Follow-up Status <span className="font-normal text-slate-400">(in Lead)</span>
            </h3>
          </div>
          <div className="space-y-3 py-2 text-xs">
            <div className="flex items-start gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1" />
              <div>
                <div className="font-bold text-slate-900">Message Sent</div>
                <div className="text-[10px] text-slate-500">20 Oct 2026, 10:05 AM</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1" />
              <div>
                <div className="font-bold text-slate-900">Delivered</div>
                <div className="text-[10px] text-slate-500">20 Oct 2026, 10:05 AM</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1" />
              <div>
                <div className="font-bold text-slate-900">Read</div>
                <div className="text-[10px] text-slate-500">20 Oct 2026, 10:07 AM</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300 mt-1" />
              <div>
                <div className="font-semibold text-slate-500">Reply (Pending)</div>
                <div className="text-[10px] text-slate-400">&mdash;</div>
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-emerald-700 font-bold text-center">
            Tracking Active &bull; 96% Response Rate
          </div>
        </div>
      </div>
    </div>
  );
}
