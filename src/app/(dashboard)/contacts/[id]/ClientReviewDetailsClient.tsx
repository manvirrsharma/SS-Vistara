"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { NativeCallModal, NativeCallSession } from "@/components/NativeCallModal";
import {
  Users,
  PhoneCall,
  Calendar,
  CheckCircle2,
  Star,
  MapPin,
  MessageSquare,
  Building2,
  Briefcase,
  FileText,
  Download,
  Share2,
  Send,
  Eye,
  Folder,
  ArrowRight,
  Clock,
  ChevronDown,
  UserCheck,
  Check,
  HelpCircle,
  ArrowLeft,
  FileSpreadsheet,
} from "lucide-react";

interface ClientReviewDetailsProps {
  contact: any;
  currentUser: any;
  projects: any[];
  staffList: any[];
  properties: any[];
}

export function ClientReviewDetailsClient({
  contact,
  currentUser,
  projects,
  staffList,
  properties,
}: ClientReviewDetailsProps) {
  const [selectedDateRange, setSelectedDateRange] = useState("01 Nov 2026 – 30 Nov 2026");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedStaff, setSelectedStaff] = useState("ALL");

  // Native Click-to-Call Modal state
  const [nativeCallSession, setNativeCallSession] = useState<NativeCallSession | null>(null);
  const [nativeCallOpen, setNativeCallOpen] = useState(false);

  const primaryLead = contact.leads?.[0] || null;

  return (
    <div className="space-y-4 pb-12 font-sans text-slate-900">
      {/* 1. Header Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/contacts"
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-900 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Client Details & Review Management
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Complete client information, visit review and feedback in one place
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
              <option value="All Time">All Time</option>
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
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
              <option value="padmanabha">Padmanabha Residency</option>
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

      {/* 2. Top Row: 5 Metric Cards matching reference */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-600">Total Clients</span>
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">1,386</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PhoneCall className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-600">Contacted</span>
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">892</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-600">Site Visits</span>
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">286</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-600">Reviewed</span>
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">204</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center">
              <Star className="w-4 h-4 fill-amber-500" />
            </div>
            <span className="text-xs font-semibold text-slate-600">Positive Review</span>
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">
            68 <span className="text-xs text-amber-600 font-bold">(92%)</span>
          </div>
        </div>
      </div>

      {/* 3. Main Section: Client Profile + Site Visit & Review + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (3.8 Cols): Client Profile */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-600" />
                Client Profile
              </h2>
              <button className="px-2 py-0.5 rounded bg-blue-50 text-blue-600 font-bold text-[10px]">
                ✎ Edit
              </button>
            </div>

            <div className="flex items-start gap-3 py-3">
              <div className="w-14 h-14 rounded-full bg-slate-800 text-white font-bold text-lg flex items-center justify-center flex-shrink-0 shadow-xs">
                {contact.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-black text-slate-900 leading-tight">
                  {contact.name || "Vikram Malhotra"}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-slate-700 font-semibold mt-1">
                  <PhoneCall className="w-3 h-3 text-slate-400" />
                  <span>{contact.phone || "+91 98190 77889"}</span>
                  <span className="text-emerald-500 text-sm">💬</span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  <span>{contact.city || "Nanded"}, {contact.locality || "Maharashtra"}</span>
                </div>
                <div className="text-[11px] text-slate-600 font-medium">
                  {contact.profession || "Businessman"}
                </div>
                <div className="mt-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Interested
                  </span>
                </div>
              </div>
            </div>

            {/* Profile Field Specifications */}
            <div className="space-y-1.5 text-xs pt-2 border-t border-slate-100 text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">Project</span>
                <strong className="text-slate-900">: Padmanabha Residency</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Requirement</span>
                <strong className="text-slate-900">: 2 BHK (1200 &ndash; 1500 Sq.Ft.)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Budget</span>
                <strong className="text-slate-900">: ₹ 40 &ndash; 50 Lakh</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Lead Source</span>
                <strong className="text-slate-900">: Facebook (Video)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Enquiry Date</span>
                <strong className="text-slate-900">: 07 Nov 2026</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Assigned To</span>
                <strong className="text-slate-900">: {contact.assignedTo?.name || "Amit Verma"}</strong>
              </div>
              <div className="flex justify-between text-rose-600 font-bold">
                <span className="text-rose-600">Next Follow-up</span>
                <span>: 23 Nov 2026, 11:00 AM</span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Column (5.7 Cols): Site Visit & Review */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-xs font-bold text-slate-900">Site Visit & Review</h2>
              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Visit Completed (18 Nov 2026)
                </span>
                <span className="flex items-center gap-1 font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  Review Given (5 Star)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 pt-3">
              {/* Elevation Thumbnail */}
              <div className="md:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-36 relative">
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent flex items-end p-2 text-white">
                  <span className="text-xs font-bold">Padmanabha Residency</span>
                </div>
              </div>

              {/* Visit Details */}
              <div className="md:col-span-7 space-y-1.5 text-xs">
                <div className="font-bold text-slate-900 text-xs pb-1">Visit Details</div>
                <div className="flex justify-between text-slate-600">
                  <span>Visit Date</span>
                  <strong className="text-slate-900">: 18 Nov 2026</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Visit Time</span>
                  <strong className="text-slate-900">: 04:00 PM</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Visited By</span>
                  <strong className="text-slate-900">: Shailesh Mukhedkar</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Remark</span>
                  <strong className="text-slate-900">: Client is happy with project.</strong>
                </div>

                {/* Client Review Box */}
                <div className="mt-3 p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                  <div className="flex items-center gap-1 text-amber-500">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                  </div>
                  <p className="text-xs font-bold text-slate-900 mt-1">
                    &ldquo;Excellent Project, Great Location!&rdquo;
                  </p>
                  <div className="text-[10px] text-slate-500 mt-0.5">&ndash; Vikram Malhotra</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (2.5 Cols): Quick Actions */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 flex flex-col justify-between">
          <div className="pb-2 border-b border-slate-100">
            <h2 className="text-xs font-bold text-slate-900">Quick Actions</h2>
          </div>

          <div className="space-y-1.5 pt-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setNativeCallSession({
                  leadId: primaryLead?.id,
                  contactId: contact.id,
                  name: contact.name,
                  phone: contact.phone,
                  project: primaryLead?.projectInterests?.[0]?.project?.name || "Padmanabha Residency",
                });
                setNativeCallOpen(true);
              }}
              className="w-full p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold flex items-center gap-2 transition text-left cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5 text-emerald-700" />
              <span>Call Client (SIM / Phone Link)</span>
            </button>

            <button
              onClick={() => alert("Opening WhatsApp chat...")}
              className="w-full p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold flex items-center gap-2 transition"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>

            <button
              onClick={() => alert("Scheduling next follow-up...")}
              className="w-full p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold flex items-center gap-2 transition"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Schedule Follow-up</span>
            </button>

            <button
              onClick={() => alert("Booking new site visit...")}
              className="w-full p-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold flex items-center gap-2 transition"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book Site Visit</span>
            </button>

            <button
              onClick={() => alert("Sending project brochure to client WhatsApp & Email...")}
              className="w-full p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold flex items-center gap-2 transition"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Send Brochure</span>
            </button>

            <button
              onClick={() => alert("Transfer lead to another sales executive...")}
              className="w-full p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold flex items-center gap-2 transition"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Transfer Lead</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Activity History & Documents & Media Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Activity History Timeline (6 Cols) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              Activity History
            </h3>
          </div>

          <div className="space-y-3 pt-3 text-xs">
            <div className="flex items-start justify-between gap-2 p-2 rounded-xl bg-slate-50/70 border border-slate-100">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Site Visit Completed</div>
                  <div className="text-[11px] text-slate-500">Client is satisfied with the project.</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">18 Nov 2026, 04:45 PM</div>
                </div>
              </div>
              <button className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                View Details
              </button>
            </div>

            <div className="flex items-start justify-between gap-2 p-2 rounded-xl bg-slate-50/70 border border-slate-100">
              <div className="flex items-start gap-2">
                <PhoneCall className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Initial Call</div>
                  <div className="text-[11px] text-slate-500">Requirement discussed.</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">07 Nov 2026, 02:30 PM</div>
                </div>
              </div>
            </div>

            <div className="flex items-start justify-between gap-2 p-2 rounded-xl bg-slate-50/70 border border-slate-100">
              <div className="flex items-start gap-2">
                <MessageSquare className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">WhatsApp Sent</div>
                  <div className="text-[11px] text-slate-500">Project Details & Brochure</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">07 Nov 2026, 01:15 PM</div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded font-bold text-[10px] text-blue-700 bg-blue-50">
                Delivered ✓✓
              </span>
            </div>

            <div className="flex items-start justify-between gap-2 p-2 rounded-xl bg-slate-50/70 border border-slate-100">
              <div className="flex items-start gap-2">
                <Users className="w-4 h-4 text-indigo-500 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Lead Created</div>
                  <div className="text-[11px] text-slate-500">From Facebook (Video)</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">07 Nov 2026, 11:20 AM</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Documents & Media Grid (6 Cols) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              Documents & Media
            </h3>
            <span className="text-[10px] font-bold text-blue-600 cursor-pointer hover:underline">View All</span>
          </div>

          <div className="grid grid-cols-4 gap-2.5 pt-3 text-center">
            <div className="p-2.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition cursor-pointer">
              <FileText className="w-5 h-5 text-rose-500 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Brochure</div>
            </div>
            <div className="p-2.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition cursor-pointer">
              <FileSpreadsheet className="w-5 h-5 text-blue-500 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Floor Plan</div>
            </div>
            <div className="p-2.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition cursor-pointer">
              <Building2 className="w-5 h-5 text-purple-500 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Project Photos</div>
            </div>
            <div className="p-2.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition cursor-pointer">
              <Eye className="w-5 h-5 text-amber-500 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Video Tour</div>
            </div>
            <div className="p-2.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition cursor-pointer">
              <FileText className="w-5 h-5 text-rose-500 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Cost Sheet</div>
            </div>
            <div className="p-2.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition cursor-pointer">
              <MapPin className="w-5 h-5 text-blue-500 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Location Map</div>
            </div>
            <div className="p-2.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition cursor-pointer">
              <Building2 className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Presentation</div>
            </div>
            <div className="p-2.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition cursor-pointer">
              <Folder className="w-5 h-5 text-emerald-600 fill-emerald-600/20 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Client Folder</div>
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Project Folder : Padmanabha Residency</span>
            <span className="font-bold text-blue-600">8 Files Available</span>
          </div>
        </div>
      </div>

      {/* 5. Client Folder All Files & Client Feedback Summary Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Client Folder – All Files (8 Cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Folder className="w-3.5 h-3.5 text-blue-600" />
              Client Folder &ndash; All Files
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">{contact.name}</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">Padmanabha Residency</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3">
            <div className="p-3 rounded-xl border border-slate-200 bg-amber-50/30 text-center hover:bg-amber-50 transition cursor-pointer">
              <Folder className="w-6 h-6 text-amber-500 fill-amber-500/20 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Call Records</div>
              <div className="text-[10px] text-slate-500">(5 Files)</div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-amber-50/30 text-center hover:bg-amber-50 transition cursor-pointer">
              <Folder className="w-6 h-6 text-amber-500 fill-amber-500/20 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">WhatsApp Chats</div>
              <div className="text-[10px] text-slate-500">(12 Files)</div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-amber-50/30 text-center hover:bg-amber-50 transition cursor-pointer">
              <Folder className="w-6 h-6 text-amber-500 fill-amber-500/20 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Site Visit Photos</div>
              <div className="text-[10px] text-slate-500">(18 Files)</div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-amber-50/30 text-center hover:bg-amber-50 transition cursor-pointer">
              <Folder className="w-6 h-6 text-amber-500 fill-amber-500/20 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Documents</div>
              <div className="text-[10px] text-slate-500">(6 Files)</div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-amber-50/30 text-center hover:bg-amber-50 transition cursor-pointer">
              <Folder className="w-6 h-6 text-amber-500 fill-amber-500/20 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-900">Reviews</div>
              <div className="text-[10px] text-slate-500">(2 Files)</div>
            </div>
          </div>
        </div>

        {/* Client Feedback Summary (4 Cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <span>👍</span> Client Feedback Summary
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-black text-slate-900 tabular-nums">5.0</span>
              <span className="text-xs font-bold text-slate-400">/ 5</span>
              <div className="flex items-center text-amber-400 ml-1">
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
              </div>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Based on 1 Review</div>
          </div>

          <button
            type="button"
            onClick={() => alert("Downloading Complete Client Report PDF...")}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Download<br />Client Report</span>
          </button>
        </div>
      </div>

      {/* Native SIM / Phone Link Click-to-Call Modal */}
      <NativeCallModal
        session={nativeCallSession}
        isOpen={nativeCallOpen}
        onClose={() => {
          setNativeCallOpen(false);
          setNativeCallSession(null);
        }}
        onCallLogged={() => {
          // Refresh details if necessary
        }}
      />
    </div>
  );
}

