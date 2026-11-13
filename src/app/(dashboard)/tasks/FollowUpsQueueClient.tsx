"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { Modal } from "@/components/Modal";
import Link from "next/link";
import { NativeCallModal, NativeCallSession } from "@/components/NativeCallModal";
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
  CheckSquare,
  Trash2,
  RefreshCw,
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
  assignedTo?: { id: string; name: string; role?: string } | null;
  lead?: {
    id: string;
    contact?: { id: string; name: string; phone: string } | null;
    projectInterests?: { project: { id: string; name: string; code: string } }[];
    propertyInterests?: { property: { name: string } }[];
  } | null;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface LeadOption {
  id: string;
  requirement?: string | null;
  contact?: { name: string; phone: string } | null;
}

interface FollowUpsQueueClientProps {
  followUps: FollowUpItem[];
  staff: { id: string; name: string; role?: string }[];
  projects: ProjectOption[];
  leads: LeadOption[];
  currentUser: { id: string; name: string; role?: string };
  currentView: string;
  statusFilter: string;
  actionFilter: string;
}

export function FollowUpsQueueClient({
  followUps,
  staff,
  projects,
  leads,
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
  const [taskTypeFilter, setTaskTypeFilter] = useState("ALL");
  const [tableStatusFilter, setTableStatusFilter] = useState("ALL");
  const [activeTab, setActiveTab] = useState<"all" | "my" | "today" | "overdue" | "completed" | "comms">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Selection state
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);

  // Task creation form state
  const [selectedLeadId, setSelectedLeadId] = useState(leads[0]?.id || "");
  const [customClientName, setCustomClientName] = useState("");
  const [taskType, setTaskType] = useState("CALL");
  const [taskTitle, setTaskTitle] = useState("Loan sanction documents collect करणे");
  const [dueDate, setDueDate] = useState("2026-10-23");
  const [dueTime, setDueTime] = useState("11:00");
  const [assigneeId, setAssigneeId] = useState(staff[0]?.id || currentUser.id);
  const [notifyApp, setNotifyApp] = useState(true);
  const [notifyWhatsApp, setNotifyWhatsApp] = useState(true);
  const [notifySms, setNotifySms] = useState(false);

  // Modal State for Task Edit / Action
  const [editingTask, setEditingTask] = useState<any | null>(null);
  const [editOutcomeNotes, setEditOutcomeNotes] = useState("");
  const [editStatus, setEditStatus] = useState("COMPLETED");

  // Native Click-to-Call Modal state
  const [nativeCallSession, setNativeCallSession] = useState<NativeCallSession | null>(null);
  const [nativeCallOpen, setNativeCallOpen] = useState(false);

  // Follow-up Reminder Popup State
  const [reminderTask, setReminderTask] = useState({
    client: "Vikram Malhotra",
    task: "Loan sanction documents collect करणे",
    dueDate: "23 Oct 2026",
    dueTime: "11:00 AM",
  });

  // Client Follow-up WhatsApp Message State
  const [whatsAppRecipient, setWhatsAppRecipient] = useState({
    name: "Vikram Malhotra",
    phone: "+91 98190 77889",
    flat: "Flat 102 – Horizon Heights",
    purpose: "Loan sanction documents",
    dueDate: "23 Oct 2026",
    dueTime: "11:00 AM",
  });

  // WhatsApp delivery logs timeline
  const [deliveryTimeline, setDeliveryTimeline] = useState([
    { title: "Message Sent", time: "20 Oct 2026, 10:05 AM", completed: true },
    { title: "Delivered", time: "20 Oct 2026, 10:05 AM", completed: true },
    { title: "Read", time: "20 Oct 2026, 10:07 AM", completed: true },
    { title: "Reply (Pending)", time: "—", completed: false },
  ]);

  // Master local follow-ups array combining database + demo items
  const [taskList, setTaskList] = useState([
    {
      id: "f-1",
      sr: 1,
      client: "Vikram Malhotra",
      phone: "+91 98190 77889",
      project: "Flat 102 | Project: Horizon Heights",
      projectName: "Horizon Heights",
      task: "Loan sanction documents collect करणे",
      taskType: "Document Collection",
      date: "23 Oct 2026",
      time: "11:00 AM",
      assignee: "Amit Verma",
      assigneeId: staff[0]?.id || currentUser.id,
      status: "Pending",
      statusBadge: "bg-amber-50 text-amber-800 border-amber-200",
      commsStatus: "Sent",
      commsTime: "20 Oct, 10:05 AM",
      commsDelivered: true,
      leadId: leads[0]?.id || null,
    },
    {
      id: "f-2",
      sr: 2,
      client: "Rahul Joshi",
      phone: "+91 98221 44332",
      project: "Flat 101 | Project: Horizon Heights",
      projectName: "Horizon Heights",
      task: "Site Visit आयोजित करणे",
      taskType: "Site Visit",
      date: "23 Oct 2026",
      time: "03:00 PM",
      assignee: "Amit Verma",
      assigneeId: staff[0]?.id || currentUser.id,
      status: "Pending",
      statusBadge: "bg-amber-50 text-amber-800 border-amber-200",
      commsStatus: "Sent",
      commsTime: "20 Oct, 12:15 PM",
      commsDelivered: true,
      leadId: leads[1]?.id || null,
    },
    {
      id: "f-3",
      sr: 3,
      client: "Sunil Deshmukh",
      phone: "+91 97672 33445",
      project: "2 BHK | Project: Padmanabha",
      projectName: "Padmanabha Residency",
      task: "Price negotiation चर्चा करणे",
      taskType: "Call",
      date: "20 Oct 2026",
      time: "05:00 PM",
      assignee: "Amit Verma",
      assigneeId: staff[0]?.id || currentUser.id,
      status: "Completed",
      statusBadge: "bg-emerald-50 text-emerald-800 border-emerald-200",
      commsStatus: "Sent",
      commsTime: "20 Oct, 04:22 PM",
      commsDelivered: true,
      leadId: null,
    },
    {
      id: "f-4",
      sr: 4,
      client: "Ratnakar Phulari",
      phone: "+91 98815 47440",
      project: "3 BHK | Project: Padmanabha",
      projectName: "Padmanabha Residency",
      task: "Follow-up: Final 2nd Floor Status",
      taskType: "Call / Follow-up",
      date: "07 Nov 2026",
      time: "10:00 AM",
      assignee: "Shivani K.",
      assigneeId: staff[1]?.id || currentUser.id,
      status: "Due Today",
      statusBadge: "bg-blue-50 text-blue-800 border-blue-200",
      commsStatus: "Sent",
      commsTime: "07 Nov, 09:15 AM",
      commsDelivered: true,
      leadId: null,
    },
    {
      id: "f-5",
      sr: 5,
      client: "Ramesh Suryakar",
      phone: "+91 72767 61173",
      project: "2 BHK | Project: Shruti",
      projectName: "Shruti",
      task: "Requirement confirm करणे",
      taskType: "Requirement",
      date: "07 Nov 2026",
      time: "04:00 PM",
      assignee: "Kaustubh P.",
      assigneeId: staff[2]?.id || currentUser.id,
      status: "Overdue",
      statusBadge: "bg-rose-50 text-rose-800 border-rose-200",
      commsStatus: "Not Sent",
      commsTime: "-",
      commsDelivered: false,
      leadId: null,
    },
  ]);

  // Combine real database followUps into taskList if any exist
  const combinedTasks = useMemo(() => {
    const list = [...taskList];
    followUps.forEach((dbItem, idx) => {
      if (!list.some((item) => item.id === dbItem.id)) {
        list.push({
          id: dbItem.id,
          sr: list.length + 1,
          client: dbItem.lead?.contact?.name || "Client",
          phone: dbItem.lead?.contact?.phone || "-",
          project: dbItem.lead?.projectInterests?.[0]?.project?.name || "General Property",
          projectName: dbItem.lead?.projectInterests?.[0]?.project?.name || "General",
          task: dbItem.description,
          taskType: dbItem.actionType,
          date: formatDate(dbItem.dueDate),
          time: new Date(dbItem.dueDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          assignee: dbItem.assignedTo?.name || "Staff",
          assigneeId: dbItem.assignedToId,
          status: dbItem.status === "COMPLETED" ? "Completed" : "Pending",
          statusBadge: dbItem.status === "COMPLETED" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200",
          commsStatus: "Sent",
          commsTime: "Today",
          commsDelivered: true,
          leadId: dbItem.leadId || null,
        });
      }
    });
    return list;
  }, [taskList, followUps]);

  // Filtered Task rows
  const filteredTasks = useMemo(() => {
    return combinedTasks.filter((item) => {
      // Search
      const matchesSearch =
        searchQuery === "" ||
        item.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.phone.includes(searchQuery) ||
        item.task.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.project.toLowerCase().includes(searchQuery.toLowerCase());

      // Tab filter
      let matchesTab = true;
      if (activeTab === "my") matchesTab = item.assigneeId === currentUser.id;
      else if (activeTab === "today") matchesTab = item.status === "Due Today";
      else if (activeTab === "overdue") matchesTab = item.status === "Overdue";
      else if (activeTab === "completed") matchesTab = item.status === "Completed";
      else if (activeTab === "comms") matchesTab = item.commsStatus === "Sent";

      // Project filter
      const matchesProject =
        selectedProject === "ALL" ||
        item.projectName.toLowerCase().includes(selectedProject.toLowerCase());

      // Staff filter
      const matchesStaff =
        selectedStaff === "ALL" ||
        item.assigneeId === selectedStaff;

      // Type filter
      const matchesType =
        taskTypeFilter === "ALL" ||
        item.taskType.toLowerCase().includes(taskTypeFilter.toLowerCase());

      // Status filter
      const matchesStatus =
        tableStatusFilter === "ALL" ||
        item.status.toLowerCase() === tableStatusFilter.toLowerCase();

      return matchesSearch && matchesTab && matchesProject && matchesStaff && matchesType && matchesStatus;
    });
  }, [combinedTasks, searchQuery, activeTab, selectedProject, selectedStaff, taskTypeFilter, tableStatusFilter, currentUser.id]);

  // Handle Save New Task to Database & UI
  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const combinedDateTime = new Date(`${dueDate}T${dueTime || "11:00"}`);

      const res = await fetch("/api/follow-ups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: selectedLeadId || undefined,
          assignedToId: assigneeId,
          dueDate: combinedDateTime.toISOString(),
          actionType: taskType,
          description: taskTitle,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save task");

      const assignedStaffName = staff.find((s) => s.id === assigneeId)?.name || currentUser.name;
      const targetLead = leads.find((l) => l.id === selectedLeadId);

      // Prepend to local task list
      setTaskList((prev) => [
        {
          id: data.followUp?.id || `f-${Date.now()}`,
          sr: prev.length + 1,
          client: targetLead?.contact?.name || customClientName || "New Client",
          phone: targetLead?.contact?.phone || "+91 98000 00000",
          project: "Project Assigned",
          projectName: "General",
          task: taskTitle,
          taskType: taskType,
          date: dueDate,
          time: dueTime,
          assignee: assignedStaffName,
          assigneeId: assigneeId,
          status: "Pending",
          statusBadge: "bg-amber-50 text-amber-800 border-amber-200",
          commsStatus: notifyWhatsApp ? "Sent" : "Not Sent",
          commsTime: "Just now",
          commsDelivered: notifyWhatsApp,
          leadId: selectedLeadId || null,
        },
        ...prev,
      ]);

      // Update Reminder card
      setReminderTask({
        client: targetLead?.contact?.name || customClientName || "New Client",
        task: taskTitle,
        dueDate: dueDate,
        dueTime: dueTime,
      });

      // Update WhatsApp card
      setWhatsAppRecipient({
        name: targetLead?.contact?.name || customClientName || "New Client",
        phone: targetLead?.contact?.phone || "+91 98000 00000",
        flat: "Assigned Flat / Project",
        purpose: taskTitle,
        dueDate: dueDate,
        dueTime: dueTime,
      });

      alert("Follow-up / Task created successfully and synchronized with database!");
      setTaskTitle("");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error saving task");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Mark Complete or Update Status
  const handleUpdateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      await fetch(`/api/follow-ups/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      setTaskList((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: newStatus === "COMPLETED" ? "Completed" : newStatus,
                statusBadge:
                  newStatus === "COMPLETED"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-amber-50 text-amber-800 border-amber-200",
              }
            : t
        )
      );
      if (editingTask) setEditingTask(null);
    } catch (err: any) {
      alert(err.message || "Failed to update status");
    }
  };

  // Toggle selection for all rows
  const handleSelectAll = (checked: boolean) => {
    if (checked) setSelectedTaskIds(filteredTasks.map((t) => t.id));
    else setSelectedTaskIds([]);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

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
              {projects.map((p) => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
              <option value="Padmanabha">Padmanabha Residency</option>
              <option value="Horizon">Horizon Heights</option>
              <option value="Vedant">Vedant Nagar</option>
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
        <div
          onClick={() => setActiveTab("all")}
          className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5 cursor-pointer hover:border-blue-300 transition"
        >
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            Total Follow-ups
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">1,248</div>
        </div>

        <div
          onClick={() => setActiveTab("completed")}
          className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5 cursor-pointer hover:border-emerald-300 transition"
        >
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Completed
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">
            892 <span className="text-xs text-emerald-600 font-bold">(71%)</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("today")}
          className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5 cursor-pointer hover:border-blue-300 transition"
        >
          <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Due Today
          </div>
          <div className="text-xl font-black text-slate-900 tabular-nums">126</div>
        </div>

        <div
          onClick={() => setActiveTab("overdue")}
          className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5 cursor-pointer hover:border-rose-300 transition"
        >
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

        <div
          onClick={() => setActiveTab("comms")}
          className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5 cursor-pointer hover:border-emerald-300 transition"
        >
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
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap cursor-pointer ${
                activeTab === "all"
                  ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              All Follow-ups ({combinedTasks.length})
            </button>
            <button
              onClick={() => setActiveTab("my")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap cursor-pointer ${
                activeTab === "my"
                  ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              My Follow-ups (My Tasks)
            </button>
            <button
              onClick={() => setActiveTab("today")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap cursor-pointer ${
                activeTab === "today"
                  ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Today&apos;s Tasks (126)
            </button>
            <button
              onClick={() => setActiveTab("overdue")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap cursor-pointer ${
                activeTab === "overdue"
                  ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                  : "bg-white text-rose-600 border-slate-200 hover:bg-rose-50"
              }`}
            >
              Overdue (248)
            </button>
            <button
              onClick={() => setActiveTab("completed")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap cursor-pointer ${
                activeTab === "completed"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Completed (892)
            </button>
            <button
              onClick={() => setActiveTab("comms")}
              className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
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

              <select
                value={taskTypeFilter}
                onChange={(e) => setTaskTypeFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium cursor-pointer"
              >
                <option value="ALL">Task Type : All</option>
                <option value="Call">Call</option>
                <option value="Site Visit">Site Visit</option>
                <option value="Document Collection">Document Collection</option>
                <option value="Requirement">Requirement</option>
              </select>

              <select
                value={tableStatusFilter}
                onChange={(e) => setTableStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium cursor-pointer"
              >
                <option value="ALL">Status : All</option>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
                <option value="Due Today">Due Today</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>

            {selectedTaskIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  alert(`Bulk Action: Marking ${selectedTaskIds.length} tasks as Completed.`);
                  setTaskList((prev) =>
                    prev.map((t) =>
                      selectedTaskIds.includes(t.id)
                        ? { ...t, status: "Completed", statusBadge: "bg-emerald-50 text-emerald-800 border-emerald-200" }
                        : t
                    )
                  );
                  setSelectedTaskIds([]);
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition"
              >
                Complete Selected ({selectedTaskIds.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const formEl = document.getElementById("add-task-form");
                formEl?.scrollIntoView({ behavior: "smooth" });
              }}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-2xs flex items-center gap-1 transition cursor-pointer"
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
                    <th className="py-2.5 px-2 text-center w-6">
                      <input
                        type="checkbox"
                        checked={selectedTaskIds.length === filteredTasks.length && filteredTasks.length > 0}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                      />
                    </th>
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
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No tasks match the active filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={selectedTaskIds.includes(row.id)}
                            onChange={() => handleToggleSelect(row.id)}
                          />
                        </td>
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
                          <button
                            type="button"
                            onClick={() => {
                              const nextStatus = row.status === "Completed" ? "Pending" : "COMPLETED";
                              handleUpdateTaskStatus(row.id, nextStatus);
                            }}
                            className={`px-2 py-0.5 rounded font-bold text-[10px] border cursor-pointer hover:opacity-80 transition ${row.statusBadge}`}
                          >
                            {row.status}
                          </button>
                        </td>
                        <td className="py-2.5 px-2 text-[11px]">
                          <div className="flex items-center gap-1 text-emerald-700 font-semibold">
                            <MessageSquare className="w-3 h-3 text-emerald-600" />
                            <span>{row.commsStatus}</span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {row.commsTime} {row.commsDelivered && <span className="text-blue-600 font-bold">✓✓ Delivered</span>}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <div className="flex items-center justify-center gap-1.5 text-slate-400">
                            <button
                              type="button"
                              onClick={() => {
                                setNativeCallSession({
                                  leadId: row.leadId || undefined,
                                  name: row.client,
                                  phone: row.phone,
                                  project: row.projectName || row.project,
                                });
                                setNativeCallOpen(true);
                              }}
                              className="p-1 hover:text-emerald-600 transition"
                              title="Native SIM / Phone Link Call"
                            >
                              <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setWhatsAppRecipient({
                                  name: row.client,
                                  phone: row.phone,
                                  flat: row.project,
                                  purpose: row.task,
                                  dueDate: row.date,
                                  dueTime: row.time,
                                });
                                alert(`Ready to send WhatsApp to ${row.client} (${row.phone})!`);
                              }}
                              className="p-1 hover:text-emerald-600"
                              title="WhatsApp Message"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask(row);
                                setEditStatus(row.status === "Completed" ? "COMPLETED" : "PENDING");
                              }}
                              className="p-1 hover:text-blue-600"
                              title="Edit / Record Outcome"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Delete follow-up task for ${row.client}?`)) {
                                  setTaskList((prev) => prev.filter((i) => i.id !== row.id));
                                }
                              }}
                              className="p-1 hover:text-rose-600"
                              title="Delete Task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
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
              <div
                onClick={() => {
                  setReminderTask({
                    client: "Vikram Malhotra",
                    task: "Loan sanction documents collect करणे",
                    dueDate: "23 Oct 2026",
                    dueTime: "11:00 AM",
                  });
                  alert("Switched reminder focus to Vikram Malhotra");
                }}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1 cursor-pointer hover:bg-slate-100 transition"
              >
                <span className="text-[10px] font-black text-amber-700 bg-amber-100/70 px-1.5 py-0.5 rounded">
                  11:00 AM
                </span>
                <div className="font-bold text-slate-900 mt-1">Vikram Malhotra</div>
                <div className="text-[11px] text-slate-500">Document Collection</div>
              </div>

              <div
                onClick={() => {
                  setReminderTask({
                    client: "Rahul Joshi",
                    task: "Site Visit आयोजित करणे",
                    dueDate: "23 Oct 2026",
                    dueTime: "03:00 PM",
                  });
                  alert("Switched reminder focus to Rahul Joshi");
                }}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1 cursor-pointer hover:bg-slate-100 transition"
              >
                <span className="text-[10px] font-black text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded">
                  03:00 PM
                </span>
                <div className="font-bold text-slate-900 mt-1">Rahul Joshi</div>
                <div className="text-[11px] text-slate-500">Site Visit</div>
              </div>

              <div
                onClick={() => {
                  setReminderTask({
                    client: "Ramesh Suryakar",
                    task: "Requirement confirm करणे",
                    dueDate: "07 Nov 2026",
                    dueTime: "04:00 PM",
                  });
                  alert("Switched reminder focus to Ramesh Suryakar");
                }}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1 cursor-pointer hover:bg-slate-100 transition"
              >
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
              <div
                onClick={() => setActiveTab("comms")}
                className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-100 cursor-pointer hover:bg-emerald-100 transition"
              >
                <div className="flex items-center justify-between font-bold text-emerald-900 text-[11px]">
                  <span>WhatsApp Sent (10)</span>
                  <span className="text-[9px] text-slate-400 font-normal">2 min ago</span>
                </div>
                <div className="text-[10px] text-emerald-800">10 follow-up messages sent.</div>
              </div>

              <div
                onClick={() => setActiveTab("today")}
                className="p-2 rounded-lg bg-blue-50/70 border border-blue-100 cursor-pointer hover:bg-blue-100 transition"
              >
                <div className="flex items-center justify-between font-bold text-blue-900 text-[11px]">
                  <span>Follow-up Due (6)</span>
                  <span className="text-[9px] text-slate-400 font-normal">15 min ago</span>
                </div>
                <div className="text-[10px] text-blue-800">6 follow-ups due today.</div>
              </div>

              <div
                onClick={() => setActiveTab("overdue")}
                className="p-2 rounded-lg bg-amber-50/70 border border-amber-100 cursor-pointer hover:bg-amber-100 transition"
              >
                <div className="flex items-center justify-between font-bold text-amber-900 text-[11px]">
                  <span>Overdue Tasks (4)</span>
                  <span className="text-[9px] text-slate-400 font-normal">30 min ago</span>
                </div>
                <div className="text-[10px] text-amber-800">4 follow-ups are overdue.</div>
              </div>

              <div
                onClick={() => router.push("/site-visits")}
                className="p-2 rounded-lg bg-indigo-50/70 border border-indigo-100 cursor-pointer hover:bg-indigo-100 transition"
              >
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

      {/* 4. Bottom 4-Card Module Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Module 1: Add Follow-up / Task */}
        <div id="add-task-form" className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              Add Follow-up / Task
            </h3>
          </div>
          <form onSubmit={handleSaveTask} className="space-y-2 pt-2 text-xs">
            <div>
              <label className="text-[10px] font-bold text-slate-500">Client / Lead *</label>
              <select
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className="w-full mt-0.5 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs cursor-pointer"
              >
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.contact?.name || "Lead"} &ndash; {l.contact?.phone || ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500">Task Title *</label>
              <input
                type="text"
                required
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
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Due Time *</label>
                <input
                  type="time"
                  required
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500">Assign To *</label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs cursor-pointer"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 pt-1 text-[10px]">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyApp}
                  onChange={(e) => setNotifyApp(e.target.checked)}
                />
                App Notif
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyWhatsApp}
                  onChange={(e) => setNotifyWhatsApp(e.target.checked)}
                />
                WhatsApp
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifySms}
                  onChange={(e) => setNotifySms(e.target.checked)}
                />
                SMS
              </label>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-1.5 mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-2xs transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              {isSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isSubmitting ? "Saving..." : "Save Task"}</span>
            </button>
          </form>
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
            <div className="w-10 h-10 rounded-full bg-slate-800 text-white font-bold mx-auto flex items-center justify-center text-xs">
              {reminderTask.client.slice(0, 2).toUpperCase()}
            </div>
            <div className="font-bold text-slate-900 text-sm">{reminderTask.client}</div>
            <p className="text-[11px] text-slate-600">{reminderTask.task}</p>
            <div className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-900 font-semibold text-xs border border-amber-200">
              Due: {reminderTask.dueDate} &bull; {reminderTask.dueTime}
            </div>
          </div>
          <div className="flex gap-2 pt-2 border-t border-slate-100 text-xs">
            <button
              type="button"
              onClick={() => alert(`Reminder for ${reminderTask.client} snoozed by 30 minutes!`)}
              className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-[11px] cursor-pointer"
            >
              Snooze (30 min)
            </button>
            <Link
              href="/leads"
              className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-center text-[11px] shadow-2xs cursor-pointer"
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
            <p className="font-bold">नमस्कार {whatsAppRecipient.name} जी,</p>
            <p className="leading-relaxed">
              आपल्या {whatsAppRecipient.flat} संदर्भात, आपल्याशी ठरल्याप्रमाणे {whatsAppRecipient.purpose} संदर्भातील माहिती कृपया पाठवावी.
            </p>
            <div className="text-[10px] text-slate-500 pt-1">
              Follow-up Date: {whatsAppRecipient.dueDate} &bull; Time: {whatsAppRecipient.dueTime}
            </div>
            <div className="flex justify-between items-end pt-1">
              <span className="font-bold text-[10px]">SS Vistara Realty</span>
              <span className="text-[9px] text-slate-400">10:05 AM ✓✓</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              alert(`WhatsApp message queued and dispatched to ${whatsAppRecipient.name} (${whatsAppRecipient.phone})!`);
              setDeliveryTimeline([
                { title: "Message Sent", time: "Just now", completed: true },
                { title: "Delivered", time: "Just now", completed: true },
                { title: "Read", time: "Pending", completed: false },
                { title: "Reply (Pending)", time: "—", completed: false },
              ]);
            }}
            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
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
            {deliveryTimeline.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                <span className={`w-2.5 h-2.5 rounded-full mt-1 ${item.completed ? "bg-emerald-500" : "bg-slate-300"}`} />
                <div>
                  <div className={`font-bold ${item.completed ? "text-slate-900" : "text-slate-500 font-medium"}`}>
                    {item.title}
                  </div>
                  <div className="text-[10px] text-slate-500">{item.time}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-emerald-700 font-bold text-center">
            Tracking Active &bull; 96% Response Rate
          </div>
        </div>
      </div>

      {/* Edit / Outcome Modal */}
      {editingTask && (
        <Modal isOpen={Boolean(editingTask)} onClose={() => setEditingTask(null)} maxWidth="max-w-md">
          <div className="p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Update Follow-up Task: {editingTask.client}
            </h3>
            <p className="text-xs text-slate-600">
              {editingTask.task} &bull; Assigned to {editingTask.assignee}
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="PENDING">Pending</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Outcome Notes</label>
                <textarea
                  rows={2}
                  value={editOutcomeNotes}
                  onChange={(e) => setEditOutcomeNotes(e.target.value)}
                  placeholder="e.g. Spoke with client, requested loan docs via WhatsApp"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateTaskStatus(editingTask.id, editStatus)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs"
                >
                  Save Outcome
                </button>
              </div>
            </div>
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
        onCallLogged={(data) => {
          // If a follow-up item was active, auto-refresh status
          if (data?.leadId) {
            router.refresh();
          }
        }}
      />
    </div>
  );
}
