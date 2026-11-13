"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/StatusBadge";
import {
  Phone,
  PhoneCall,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle,
  Search,
  Filter,
  User,
  Building,
  RefreshCw,
  ShieldAlert,
  ChevronRight,
  Plus,
  Radio,
} from "lucide-react";
import { LiveKitCallModal } from "@/components/LiveKitCallModal";
import { NativeCallModal, NativeCallSession } from "@/components/NativeCallModal";
import { DialpadModal } from "@/components/DialpadModal";

interface Project {
  id: string;
  name: string;
  code: string;
  locality: string;
  city: string;
}

interface LeadRecord {
  id: string;
  stage: string;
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
  currentUserId: string;
  currentUserRole: string;
  initialSelectedLeadId?: string;
}

const CALL_OUTCOMES = [
  { id: "POSITIVE_INTERESTED", label: "Positive & Interested", color: "text-[#2C4233] bg-[#EDF2EC]" },
  { id: "CALLBACK_REQUESTED", label: "Callback Requested", color: "text-[#986C2D] bg-[#FDF6E2]" },
  { id: "NOT_REACHABLE", label: "Not Reachable", color: "text-[#63655D] bg-[#F2F0EB]" },
  { id: "SWITCH_OFF", label: "Switched Off", color: "text-[#63655D] bg-[#F2F0EB]" },
  { id: "BUSY", label: "Busy / Call Waiting", color: "text-[#63655D] bg-[#F2F0EB]" },
  { id: "OUT_OF_COVERAGE", label: "Out of Coverage", color: "text-[#63655D] bg-[#F2F0EB]" },
  { id: "NOT_INTERESTED", label: "Not Interested", color: "text-[#A5423B] bg-[#FDF0EE]" },
  { id: "WRONG_NUMBER", label: "Wrong Number", color: "text-[#A5423B] bg-[#FDF0EE]" },
  { id: "REQUIREMENT_CLOSED", label: "Requirement Closed / Bought Elsewhere", color: "text-[#4B4D46] bg-[#FAF9F5]" },
  { id: "DO_NOT_CALL", label: "DO NOT CALL (Customer Requested)", color: "text-[#932323] bg-[#FAF0F0]" },
];

export function CallingWorkspaceClient({
  initialLeads,
  projects,
  currentUserId,
  currentUserRole,
  initialSelectedLeadId,
}: Props) {
  const router = useRouter();
  const [leads, setLeads] = useState<LeadRecord[]>(initialLeads);
  const [selectedLeadId, setSelectedLeadId] = useState<string>(
    initialSelectedLeadId || initialLeads[0]?.id || ""
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [callbackDueOnly, setCallbackDueOnly] = useState(false);
  const [excludeDnc, setExcludeDnc] = useState(true);

  // Call Logging Form State
  const [outcome, setOutcome] = useState("POSITIVE_INTERESTED");
  const [notes, setNotes] = useState("");
  const [interestLevel, setInterestLevel] = useState("HIGH");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [nextFollowUpAction, setNextFollowUpAction] = useState("CALL");
  const [nextFollowUpDesc, setNextFollowUpDesc] = useState("");

  // Qualification State
  const [stage, setStage] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [preferredLocation, setPreferredLocation] = useState("");
  const [preferredConfig, setPreferredConfig] = useState("");
  const [requirement, setRequirement] = useState("Buy");
  const [paymentPreference, setPaymentPreference] = useState("");
  const [possessionPreference, setPossessionPreference] = useState("");
  const [buyingTimeline, setBuyingTimeline] = useState("");
  const [purposeOfPurchase, setPurposeOfPurchase] = useState("");
  const [customerRemarks, setCustomerRemarks] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [liveKitCallOpen, setLiveKitCallOpen] = useState(false);
  const [nativeCallSession, setNativeCallSession] = useState<NativeCallSession | null>(null);
  const [nativeCallOpen, setNativeCallOpen] = useState(false);
  const [dialpadOpen, setDialpadOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Currently Active Lead
  const activeLead = leads.find((l) => l.id === selectedLeadId) || null;

  // Sync form when active lead changes
  const handleSelectLead = (lead: LeadRecord) => {
    setSelectedLeadId(lead.id);
    setOutcome("POSITIVE_INTERESTED");
    setNotes("");
    setNextFollowUpDate("");
    setNextFollowUpDesc("");
    setFormMsg(null);

    // Populate qualification
    setStage(lead.stage);
    setBudgetMin(lead.budgetMin ? String(lead.budgetMin) : "");
    setBudgetMax(lead.budgetMax ? String(lead.budgetMax) : "");
    setPreferredLocation(lead.preferredLocation || "");
    setPreferredConfig(lead.preferredConfig || "");
    setRequirement(lead.requirement || "Buy");
    setPaymentPreference(lead.paymentPreference || "");
    setPossessionPreference(lead.possessionPreference || "");
    setBuyingTimeline(lead.buyingTimeline || "");
    setPurposeOfPurchase(lead.purposeOfPurchase || "");
    setCustomerRemarks(lead.customerRemarks || "");
    setSelectedProjectIds(lead.projectInterests.map((pi) => pi.project.id));
  };

  // Filter leads for left queue list
  const filteredQueue = leads.filter((lead) => {
    if (excludeDnc && lead.contact.doNotCall) return false;
    if (projectFilter !== "ALL") {
      const hasProj = lead.projectInterests.some((pi) => pi.project.id === projectFilter);
      if (!hasProj) return false;
    }
    if (callbackDueOnly) {
      if (!lead.nextFollowUpDate) return false;
      const dueDate = new Date(lead.nextFollowUpDate);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (dueDate > today) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = lead.contact.name.toLowerCase().includes(q);
      const matchPhone = lead.contact.phone.includes(q);
      const matchLoc = (lead.preferredLocation || "").toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchLoc) return false;
    }
    return true;
  });

  // Handle Call Submission
  const handleSubmitCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead) return;

    if (outcome === "CALLBACK_REQUESTED" && !nextFollowUpDate) {
      setFormMsg({ type: "error", text: "Callback due date is required when outcome is Callback Requested." });
      return;
    }

    setSaving(true);
    setFormMsg(null);

    try {
      const res = await fetch(`/api/leads/${activeLead.id}/calls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome,
          notes,
          interestLevel,
          nextFollowUpDate: nextFollowUpDate || undefined,
          nextFollowUpAction,
          nextFollowUpDesc: nextFollowUpDesc || (nextFollowUpDate ? `Follow-up call with ${activeLead.contact.name}` : undefined),
          stage: stage || undefined,
          budgetMin: budgetMin || undefined,
          budgetMax: budgetMax || undefined,
          preferredLocation: preferredLocation || undefined,
          preferredConfig: preferredConfig || undefined,
          requirement: requirement || undefined,
          paymentPreference: paymentPreference || undefined,
          possessionPreference: possessionPreference || undefined,
          buyingTimeline: buyingTimeline || undefined,
          purposeOfPurchase: purposeOfPurchase || undefined,
          customerRemarks: customerRemarks || undefined,
          interestedProjectIds: selectedProjectIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to log call.");
      }

      setFormMsg({ type: "success", text: "Call logged and qualification updated successfully." });

      // Refresh lead in local state
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id !== activeLead.id) return l;
          const isDnc = outcome === "DO_NOT_CALL";
          return {
            ...l,
            stage: isDnc ? "LOST_CLOSED" : stage || l.stage,
            budgetMin: budgetMin ? parseFloat(budgetMin) : l.budgetMin,
            budgetMax: budgetMax ? parseFloat(budgetMax) : l.budgetMax,
            preferredLocation: preferredLocation || l.preferredLocation,
            preferredConfig: preferredConfig || l.preferredConfig,
            nextFollowUpDate: nextFollowUpDate || (isDnc ? null : l.nextFollowUpDate),
            lastContactDate: new Date().toISOString(),
            contact: {
              ...l.contact,
              doNotCall: isDnc ? true : l.contact.doNotCall,
            },
            callLogs: [
              {
                id: data.callLog.id,
                outcome,
                callTime: new Date().toISOString(),
                notes,
                interestLevel,
                staff: { id: currentUserId, name: "You" },
              },
              ...l.callLogs,
            ],
          };
        })
      );

      // Reset outcome notes
      setNotes("");
      setNextFollowUpDate("");
      setNextFollowUpDesc("");
    } catch (err: any) {
      setFormMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-7xl">
      <PageHeader
        title="Calling Workspace"
        subtitle="Call list, click to call, customer needs, and notes"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDialpadOpen(true)}
              className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded shadow-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Dial New Number</span>
            </button>
            <Link
              href="/leads"
              className="px-3 py-1.5 text-xs text-[#4B4D46] hover:text-[#111210] border border-[#E7E5DE] rounded bg-white hover:bg-[#FAF9F5] transition"
            >
              Sales Funnel
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: CALLING QUEUE (4 Cols) */}
        <div className="lg:col-span-4 bg-white border border-[#E7E5DE] rounded flex flex-col h-[calc(100vh-210px)] min-h-[550px]">
          {/* Queue Filters */}
          <div className="p-3 border-b border-[#E7E5DE] space-y-2 bg-[#FAF9F5]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#63655D] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search queue by buyer, phone, area..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-[#E7E5DE] rounded pl-8 pr-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="w-full bg-white border border-[#E7E5DE] rounded px-2 py-1 text-xs text-[#111210]"
              >
                <option value="ALL">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-1 text-[11px] text-[#4B4D46]">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={callbackDueOnly}
                  onChange={(e) => setCallbackDueOnly(e.target.checked)}
                />
                <span>Callbacks Due Today</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeDnc}
                  onChange={(e) => setExcludeDnc(e.target.checked)}
                />
                <span>Hide DNC</span>
              </label>
            </div>
          </div>

          {/* Queue Lead List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#E7E5DE]">
            {filteredQueue.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#8B8D85]">
                No leads in queue matching current filters.
              </p>
            ) : (
              filteredQueue.map((lead) => {
                const isSelected = lead.id === activeLead?.id;
                const hasDueCallback =
                  lead.nextFollowUpDate && new Date(lead.nextFollowUpDate) <= new Date();

                return (
                  <div
                    key={lead.id}
                    onClick={() => handleSelectLead(lead)}
                    className={`p-3 cursor-pointer transition ${
                      isSelected
                        ? "bg-[#EDF2EC] border-l-4 border-[#405B48]"
                        : "hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <span className="font-medium text-xs text-[#111210] truncate">
                        {lead.contact.name}
                      </span>
                      {lead.contact.doNotCall ? (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#FAF0F0] text-[#932323]">
                          DNC
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F2F0EB] text-[#4B4D46]">
                          {lead.stage.replace(/_/g, " ").toLowerCase()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-[#63655D] mb-1">
                      <Phone className="w-3 h-3 text-[#405B48]" />
                      <span>{lead.contact.phone}</span>
                    </div>

                    {lead.preferredLocation && (
                      <div className="text-[10px] text-[#8B8D85] truncate">
                        Prefers: {lead.preferredLocation} {lead.preferredConfig ? `• ${lead.preferredConfig}` : ""}
                      </div>
                    )}

                    {lead.nextFollowUpDate && (
                      <div
                        className={`text-[10px] mt-1.5 flex items-center gap-1 font-medium ${
                          hasDueCallback ? "text-[#B91C1C]" : "text-[#986C2D]"
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        <span>Callback: {formatDate(lead.nextFollowUpDate)}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CALL DETAILS & WORKSPACE (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          {!activeLead ? (
            <div className="bg-white border border-[#E7E5DE] rounded p-12 text-center text-xs text-[#8B8D85]">
              Select a lead from the queue to start calling and qualification.
            </div>
          ) : (
            <>
              {/* Buyer Header Banner & Click-to-Call */}
              <div className="bg-white border border-[#E7E5DE] rounded p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#111210]">
                      {activeLead.contact.name}
                    </h2>
                    {activeLead.contact.doNotCall && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FAF0F0] text-[#932323] border border-[#E5C2C2]">
                        <ShieldAlert className="w-3 h-3" />
                        DO NOT CALL
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#63655D] mt-0.5">
                    Assigned To: {activeLead.assignedTo?.name || "Unassigned"} • Stage:{" "}
                    {activeLead.stage.replace(/_/g, " ")}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Internet Call Button */}
                  {activeLead.contact.doNotCall ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center px-4 py-2 text-xs font-semibold text-[#8B8D85] bg-[#F2F0EB] rounded cursor-not-allowed"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 mr-1.5 text-red-500" />
                      Calling Blocked (DNC)
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setNativeCallSession({
                            leadId: activeLead.id,
                            name: activeLead.contact.name,
                            phone: activeLead.contact.phone,
                            stage: activeLead.stage,
                          });
                          setNativeCallOpen(true);
                        }}
                        className="inline-flex items-center px-3 py-2 text-xs font-semibold text-emerald-800 border border-emerald-200 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition shadow-2xs cursor-pointer"
                        title="Click-to-Call via SIM / Phone Link"
                      >
                        <PhoneCall className="w-3.5 h-3.5 mr-1.5 text-emerald-700" />
                        <span>SIM Call ({activeLead.contact.phone})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLiveKitCallOpen(true)}
                        className="inline-flex items-center px-3 py-2 text-xs font-semibold text-white bg-[#405B48] hover:bg-[#344A3A] rounded-lg shadow-2xs btn-3d-primary transition active:scale-95 cursor-pointer"
                        title="Start HD Internet Call"
                      >
                        <Radio className="w-3.5 h-3.5 mr-1.5 text-emerald-300 animate-pulse" />
                        <span>Internet Call</span>
                      </button>
                    </>
                  )}

                  <Link
                    href={`/leads/${activeLead.id}`}
                    className="px-3 py-2 text-xs text-[#4B4D46] hover:text-[#111210] border border-[#E7E5DE] rounded bg-white hover:bg-[#FAF9F5] transition"
                  >
                    Lead Profile
                  </Link>
                </div>
              </div>

              {/* Internet Call Active Modal */}
              {liveKitCallOpen && (
                <LiveKitCallModal
                  isOpen={liveKitCallOpen}
                  leadId={activeLead.id}
                  leadName={activeLead.contact.name}
                  leadPhone={activeLead.contact.phone}
                  agentName="EstateCore Agent"
                  onClose={() => setLiveKitCallOpen(false)}
                  onCallEnded={(duration) => {
                    if (duration > 0) {
                      setNotes((prev) =>
                        prev
                          ? `${prev}\n[Internet Call Duration: ${Math.floor(duration / 60)}m ${duration % 60}s]`
                          : `[Internet Call Duration: ${Math.floor(duration / 60)}m ${duration % 60}s]`
                      );
                    }
                  }}
                />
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
                  if (data?.notes) {
                    setNotes((prev) => (prev ? `${prev}\n${data.notes}` : data.notes));
                  }
                  if (data?.outcome) {
                    setOutcome(data.outcome);
                  }
                  // Refresh lead details
                  router.refresh();
                }}
              />

              {/* DNC Alert Banner if applicable */}
              {activeLead.contact.doNotCall && (
                <div className="bg-[#FAF0F0] border border-[#E5C2C2] text-[#932323] p-3 rounded text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Do Not Call Restriction Active:</strong> This customer has requested not to be
                    contacted. Outbound queue attempts are prohibited.
                  </span>
                </div>
              )}

              {/* Form Feedback */}
              {formMsg && (
                <div
                  className={`p-3 rounded text-xs flex items-center gap-2 ${
                    formMsg.type === "success"
                      ? "bg-[#EDF2EC] border border-[#D6E0D4] text-[#2C4233]"
                      : "bg-[#FAF0F0] border border-[#E5C2C2] text-[#932323]"
                  }`}
                >
                  {formMsg.type === "success" ? (
                    <CheckCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{formMsg.text}</span>
                </div>
              )}

              {/* Call Logging Form & Qualification Form */}
              <form onSubmit={handleSubmitCall} className="space-y-4">
                {/* 1. CALL OUTCOME SECTION */}
                <div className="bg-white border border-[#E7E5DE] rounded p-4 space-y-3">
                  <h3 className="text-xs font-semibold text-[#111210] uppercase tracking-wider">
                    1. Record Call Outcome
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {CALL_OUTCOMES.map((co) => (
                      <button
                        key={co.id}
                        type="button"
                        onClick={() => setOutcome(co.id)}
                        className={`p-2 rounded text-xs font-medium border text-left flex flex-col justify-between transition ${
                          outcome === co.id
                            ? "border-[#405B48] bg-[#F4F7F4] text-[#2C4233] ring-1 ring-[#405B48]"
                            : "border-[#E7E5DE] hover:bg-[#FAF9F5] text-[#4B4D46]"
                        }`}
                      >
                        <span>{co.label}</span>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111210] mb-1">
                      Call Notes / Discussion Summary
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Discussed 3BHK flat options, customer prefers possession in 6 months..."
                      className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
                    />
                  </div>

                  {/* Callback Scheduling if requested */}
                  {(outcome === "CALLBACK_REQUESTED" || outcome === "POSITIVE_INTERESTED") && (
                    <div className="bg-[#FAF9F5] border border-[#E7E5DE] rounded p-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#111210] mb-1">
                          Callback Due Date <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="datetime-local"
                          value={nextFollowUpDate}
                          onChange={(e) => setNextFollowUpDate(e.target.value)}
                          className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#111210] mb-1">
                          Follow-Up Action Type
                        </label>
                        <select
                          value={nextFollowUpAction}
                          onChange={(e) => setNextFollowUpAction(e.target.value)}
                          className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                        >
                          <option value="CALL">Phone Call</option>
                          <option value="WHATSAPP">WhatsApp</option>
                          <option value="SITE_VISIT">Site Visit</option>
                          <option value="MEETING">Office Meeting</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#111210] mb-1">
                          Callback Notes
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Call after 5 PM regarding pricing"
                          value={nextFollowUpDesc}
                          onChange={(e) => setNextFollowUpDesc(e.target.value)}
                          className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. CUSTOMER QUALIFICATION FORM */}
                <div className="bg-white border border-[#E7E5DE] rounded p-4 space-y-3">
                  <h3 className="text-xs font-semibold text-[#111210] uppercase tracking-wider">
                    2. Buyer Qualification & Preferences
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Funnel Stage
                      </label>
                      <select
                        value={stage}
                        onChange={(e) => setStage(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      >
                        <option value="NEW_LEAD">New Lead</option>
                        <option value="CALLING_PENDING">Calling Pending</option>
                        <option value="CONTACTED">Contacted</option>
                        <option value="QUALIFIED_LEAD">Qualified Lead</option>
                        <option value="HOT_LEAD">Hot Lead</option>
                        <option value="PROJECT_DETAILS_SENT">Project Details Sent</option>
                        <option value="FOLLOW_UP_DUE">Follow-Up Due</option>
                        <option value="VISIT_PLANNED">Visit Planned</option>
                        <option value="LOST_CLOSED">Lost / Closed</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Requirement Type
                      </label>
                      <select
                        value={requirement}
                        onChange={(e) => setRequirement(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      >
                        <option value="Buy">Buy</option>
                        <option value="Investment">Investment</option>
                        <option value="Rent">Rent</option>
                        <option value="Commercial">Commercial</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Configuration (BHK)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 2BHK, 3BHK"
                        value={preferredConfig}
                        onChange={(e) => setPreferredConfig(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      >
                      </input>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Min Budget (INR)
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 4500000"
                        value={budgetMin}
                        onChange={(e) => setBudgetMin(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Max Budget (INR)
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 8000000"
                        value={budgetMax}
                        onChange={(e) => setBudgetMax(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Preferred Location
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Whitefield, Sarjapur"
                        value={preferredLocation}
                        onChange={(e) => setPreferredLocation(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Buying Timeline
                      </label>
                      <select
                        value={buyingTimeline}
                        onChange={(e) => setBuyingTimeline(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      >
                        <option value="">-- Unspecified --</option>
                        <option value="Immediate (< 15 days)">Immediate (&lt; 15 days)</option>
                        <option value="1 Month">1 Month</option>
                        <option value="1-3 Months">1-3 Months</option>
                        <option value="3-6 Months">3-6 Months</option>
                        <option value="Just Exploring">Just Exploring</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Possession Preference
                      </label>
                      <select
                        value={possessionPreference}
                        onChange={(e) => setPossessionPreference(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      >
                        <option value="">-- Unspecified --</option>
                        <option value="Ready to Move">Ready to Move</option>
                        <option value="Under Construction (< 1 yr)">Under Construction (&lt; 1 yr)</option>
                        <option value="New Launch">New Launch</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111210] mb-1">
                        Payment Mode
                      </label>
                      <select
                        value={paymentPreference}
                        onChange={(e) => setPaymentPreference(e.target.value)}
                        className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-xs text-[#111210]"
                      >
                        <option value="">-- Unspecified --</option>
                        <option value="Bank Loan">Bank Loan (Pre-approved)</option>
                        <option value="Bank Loan Needed">Bank Loan Needed</option>
                        <option value="Self Funded">Self Funded / Cash</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#111210] mb-1">
                      Link Interested Projects
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {projects.map((p) => {
                        const isInterested = selectedProjectIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedProjectIds((prev) =>
                                isInterested ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                              );
                            }}
                            className={`px-2.5 py-1 rounded text-xs border transition ${
                              isInterested
                                ? "bg-[#EDF2EC] border-[#405B48] text-[#2C4233] font-medium"
                                : "bg-[#FAF9F5] border-[#E7E5DE] text-[#4B4D46] hover:bg-white"
                            }`}
                          >
                            {p.name} [{p.code}]
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Submit Action */}
                <div className="flex justify-end items-center gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center px-5 py-2 text-xs font-semibold text-white bg-[#405B48] hover:bg-[#344A3A] rounded shadow-none transition disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin mr-1.5" />
                        Saving Call Record...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4 mr-1.5" />
                        Log Call & Update Qualification
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* 3. RECENT CALL HISTORY & STAGE AUDIT LOG */}
              <div className="bg-white border border-[#E7E5DE] rounded p-4 space-y-3">
                <h3 className="text-xs font-semibold text-[#111210] uppercase tracking-wider">
                  Call Log & Interaction History ({activeLead.callLogs.length})
                </h3>

                {activeLead.callLogs.length === 0 ? (
                  <p className="text-xs text-[#8B8D85] py-2">No calls logged yet for this lead.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#FAF9F5] text-[#4B4D46] border-b border-[#E7E5DE]">
                          <th className="py-2 px-3 font-medium">Outcome</th>
                          <th className="py-2 px-3 font-medium">Notes</th>
                          <th className="py-2 px-3 font-medium">Caller</th>
                          <th className="py-2 px-3 font-medium text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7E5DE]">
                        {activeLead.callLogs.map((c) => (
                          <tr key={c.id}>
                            <td className="py-2 px-3 font-medium text-[#111210]">
                              <span className="px-2 py-0.5 rounded text-[11px] bg-[#FAF9F5] border border-[#E7E5DE]">
                                {c.outcome.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-[#4B4D46]">{c.notes || "-"}</td>
                            <td className="py-2 px-3 text-[#63655D]">{c.staff.name}</td>
                            <td className="py-2 px-3 text-right text-[#63655D]">
                              {formatDate(c.callTime)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick Dialpad Modal */}
      <DialpadModal
        isOpen={dialpadOpen}
        onClose={() => setDialpadOpen(false)}
        onStartCall={({ name, phone, mode }) => {
          if (mode === "INTERNET_LIVEKIT") {
            setLiveKitCallOpen(true);
          } else {
            setNativeCallSession({
              leadId: activeLead?.id,
              name,
              phone,
            });
            setNativeCallOpen(true);
          }
        }}
      />
    </div>
  );
}
