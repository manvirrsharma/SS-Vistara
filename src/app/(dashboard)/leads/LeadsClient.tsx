"use client";

import { useState } from "react";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PageHeader } from "@/components/StatusBadge";
import {
  Plus,
  Search,
  Phone,
  LayoutGrid,
  Table as TableIcon,
  ChevronRight,
  ChevronDown,
  Columns3,
  Rows3,
  User,
  Calendar,
  Building,
  ArrowRight,
  Filter,
  FileSpreadsheet,
} from "lucide-react";

interface Lead {
  id: string;
  stage: string;
  source: string;
  sourceDetail: string | null;
  budgetMin: any;
  budgetMax: any;
  preferredConfig: string | null;
  preferredLocation: string | null;
  qualificationStatus: string | null;
  nextAction: string | null;
  updatedAt: string | Date;
  contact: { id: string; name: string; phone: string; email: string | null };
  assignedTo: { id: string; name: string } | null;
  propertyInterests: { property: { id: string; name: string; askingPrice: any } }[];
  followUps: { id: string; dueDate: string | Date; description: string; actionType: string }[];
  siteVisits: { id: string; scheduledDate: string | Date; status: string }[];
}

interface LeadsClientProps {
  leads: Lead[];
  staff: { id: string; name: string }[];
  properties: { id: string; name: string }[];
  currentUserId: string;
  isOwner: boolean;
  initialFilters: {
    stage: string;
    source: string;
    assignedToId: string;
    propertyId: string;
    query: string;
  };
}

const STAGES = [
  { id: "NEW_LEAD", label: "1. New Lead" },
  { id: "ATTEMPTING_CONTACT", label: "2. Attempting Contact" },
  { id: "CONTACTED", label: "3. Contacted" },
  { id: "QUALIFIED", label: "4. Qualified" },
  { id: "SALES_READY", label: "5. Sales Ready" },
  { id: "VISIT_SCHEDULED", label: "6. Visit Scheduled" },
  { id: "VISIT_COMPLETED", label: "7. Visit Completed" },
  { id: "NEGOTIATION", label: "8. Negotiation" },
  { id: "BOOKING_IN_PROGRESS", label: "9. Booking In Progress" },
  { id: "BOOKED", label: "10. Booked" },
  { id: "AGREEMENT_COLLECTIONS", label: "11. Agreement & Collections" },
  { id: "POSSESSION_CLOSED", label: "12. Possession / Closed" },
];

export function LeadsClient({
  leads,
  staff,
  properties,
  currentUserId,
  isOwner,
  initialFilters,
}: LeadsClientProps) {
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [pipelineOrientation, setPipelineOrientation] = useState<"vertical" | "horizontal">("vertical");
  const [searchQuery, setSearchQuery] = useState(initialFilters.query || "");
  const [stageFilter, setStageFilter] = useState(initialFilters.stage || "ALL");
  const [sourceFilter, setSourceFilter] = useState(initialFilters.source || "ALL");
  const [assignedFilter, setAssignedFilter] = useState(initialFilters.assignedToId || "ALL");
  const [propertyFilter, setPropertyFilter] = useState(initialFilters.propertyId || "ALL");
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [bulkAssignStaffId, setBulkAssignStaffId] = useState<string>("");
  const [bulkAssignLoading, setBulkAssignLoading] = useState(false);

  const handleBulkAssign = async () => {
    if (selectedLeadIds.length === 0 || !bulkAssignStaffId) return;
    setBulkAssignLoading(true);
    try {
      const mode = bulkAssignStaffId === "ROUND_ROBIN" ? "EVEN_DISTRIBUTION" : "SINGLE_USER";
      const res = await fetch("/api/leads/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadIds: selectedLeadIds,
          mode,
          targetStaffId: mode === "SINGLE_USER" ? bulkAssignStaffId : undefined,
          reason: "Bulk assignment via leads table",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to assign leads");
        return;
      }
      setSelectedLeadIds([]);
      setBulkAssignStaffId("");
      window.location.reload();
    } catch (err: any) {
      alert(err.message || "Network error");
    } finally {
      setBulkAssignLoading(false);
    }
  };

  // Filter leads locally for responsive instant feedback
  const filteredLeads = leads.filter((lead) => {
    if (stageFilter !== "ALL" && lead.stage !== stageFilter) return false;
    if (sourceFilter !== "ALL" && lead.source !== sourceFilter) return false;
    if (assignedFilter !== "ALL" && lead.assignedTo?.id !== assignedFilter) return false;
    if (propertyFilter !== "ALL") {
      const matchesProp = lead.propertyInterests.some((pi) => pi.property.id === propertyFilter);
      if (!matchesProp) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const nameMatch = lead.contact.name.toLowerCase().includes(q);
      const phoneMatch = lead.contact.phone.toLowerCase().includes(q);
      const propMatch = lead.propertyInterests.some((pi) =>
        pi.property.name.toLowerCase().includes(q)
      );
      if (!nameMatch && !phoneMatch && !propMatch) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <PageHeader
        title="Sales Funnel"
        subtitle="Manage prospective buyers across the 12 pipeline stages, site visits, and token bookings"
        actions={
          <div className="flex items-center gap-2.5">
            <div className="flex items-center rounded border border-[#E7E5DE] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`p-1.5 rounded text-xs flex items-center gap-1 transition ${
                  viewMode === "kanban"
                    ? "bg-[#EDF2EC] text-[#2C4233] font-medium"
                    : "text-[#4B4D46] hover:text-[#111210]"
                }`}
                title="Kanban Board View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pipeline</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded text-xs flex items-center gap-1 transition ${
                  viewMode === "table"
                    ? "bg-[#EDF2EC] text-[#2C4233] font-medium"
                    : "text-[#4B4D46] hover:text-[#111210]"
                }`}
                title="Operational Table View"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Table</span>
              </button>
            </div>

            {viewMode === "kanban" && (
              <div className="flex items-center rounded border border-[#E7E5DE] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setPipelineOrientation("vertical")}
                  className={`p-1.5 rounded text-xs flex items-center gap-1 transition cursor-pointer ${
                    pipelineOrientation === "vertical"
                      ? "bg-[#EDF2EC] text-[#2C4233] font-medium"
                      : "text-[#4B4D46] hover:text-[#111210]"
                  }`}
                  title="Vertical Stacked Pipeline (No Horizontal Scroll)"
                >
                  <Rows3 className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Vertical</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPipelineOrientation("horizontal")}
                  className={`p-1.5 rounded text-xs flex items-center gap-1 transition cursor-pointer ${
                    pipelineOrientation === "horizontal"
                      ? "bg-[#EDF2EC] text-[#2C4233] font-medium"
                      : "text-[#4B4D46] hover:text-[#111210]"
                  }`}
                  title="Horizontal Columns Pipeline"
                >
                  <Columns3 className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Horizontal</span>
                </button>
              </div>
            )}

            <Link
              href="/calling"
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#2C4233] btn-3d-secondary border border-[#D6E0D4] rounded transition"
            >
              <Phone className="w-3.5 h-3.5 mr-1.5 text-[#405B48]" />
              Calling Workspace
            </Link>

            <Link
              href="/leads/import"
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#4B4D46] hover:text-[#111210] border border-[#E7E5DE] rounded btn-3d-secondary transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-[#405B48]" />
              Import Spreadsheet
            </Link>

            <Link
              href="/leads/new"
              className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-white btn-3d-primary rounded transition-all"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Capture Lead
            </Link>
          </div>
        }
      />

      {/* Operational Funnel Summary Cards with 3D Depth */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="depth-card border border-[#E7E5DE] rounded-lg p-3 depth-stat-tile">
          <span className="text-[11px] text-[#63655D] block">Total Active Leads</span>
          <span className="text-base font-semibold text-[#111210]">
            {leads.filter((l) => !["BOOKING_WON", "LOST_CLOSED", "CLOSED_WON", "CLOSED_LOST"].includes(l.stage)).length}
          </span>
        </div>
        <div className="depth-card border border-[#E7E5DE] rounded-lg p-3 depth-stat-tile">
          <span className="text-[11px] text-[#2C4233] block">Qualified & Hot Leads</span>
          <span className="text-base font-semibold text-[#2C4233]">
            {leads.filter((l) => l.stage === "QUALIFIED_LEAD" || l.stage === "HOT_LEAD").length}
          </span>
        </div>
        <div className="depth-card border border-[#E7E5DE] rounded-lg p-3 depth-stat-tile">
          <span className="text-[11px] text-[#986C2D] block">Follow-up Due</span>
          <span className="text-base font-semibold text-[#986C2D]">
            {leads.filter((l) => l.followUps && l.followUps.length > 0).length}
          </span>
        </div>
        <div className="depth-card border border-[#E7E5DE] rounded-lg p-3 depth-stat-tile">
          <span className="text-[11px] text-[#B91C1C] block">Overdue Action</span>
          <span className="text-base font-semibold text-[#B91C1C]">
            {leads.filter((l) => {
              if (!l.followUps || l.followUps.length === 0) return false;
              const due = new Date(l.followUps[0].dueDate);
              return due < new Date();
            }).length}
          </span>
        </div>
      </div>

      {/* Filter Bar with 3D Depth */}
      <div className="depth-card border border-[#E7E5DE] rounded-lg p-3 flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        <div className="flex-1 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#4B4D46] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by buyer name, phone, or interested property..."
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded-md pl-8 pr-3 py-1.5 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white shadow-[inset_0_1px_2px_rgba(17,18,16,0.04)]"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Stages ({leads.length})</option>
            {STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} ({leads.filter((l) => l.stage === s.id).length})
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Sources</option>
            <option value="META_ADS">Meta Ads</option>
            <option value="WEBSITE">Website</option>
            <option value="PHONE_CALL">Phone Call</option>
            <option value="WALK_IN">Walk-in</option>
            <option value="REFERRAL">Referral</option>
            <option value="PROPERTY_PORTAL">Property Portal</option>
            <option value="OTHER">Other</option>
          </select>

          {isOwner && (
            <select
              value={assignedFilter}
              onChange={(e) => setAssignedFilter(e.target.value)}
              className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="ALL">All Staff</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {(searchQuery || stageFilter !== "ALL" || sourceFilter !== "ALL" || assignedFilter !== "ALL" || propertyFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setStageFilter("ALL");
                setSourceFilter("ALL");
                setAssignedFilter("ALL");
                setPropertyFilter("ALL");
              }}
              className="text-xs text-[#A5423B] hover:underline px-2 py-1"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Main View Area */}
      {viewMode === "kanban" ? (
        pipelineOrientation === "vertical" ? (
          /* Vertical Stacked Stages Pipeline (No Horizontal Scroll - fluid page height) */
          <div className="space-y-4">
            {STAGES.map((col) => {
              const stageLeads = filteredLeads.filter((l) => l.stage === col.id);
              if (stageFilter !== "ALL" && stageFilter !== col.id) return null;

              return (
                <div
                  key={col.id}
                  className="bg-white border border-[#E7E5DE] rounded-lg overflow-hidden depth-card"
                >
                  {/* Stage Accordion / Section Header */}
                  <div className="px-4 py-3 bg-gradient-to-r from-white via-[#FAF9F5] to-white border-b border-[#E7E5DE] flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#405B48]" />
                      <span className="text-xs font-semibold text-[#111210]">
                        {col.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-[#2C4233] bg-[#EDF2EC] px-2 py-0.5 rounded border border-[#D0DEC4] font-medium">
                        {stageLeads.length} lead{stageLeads.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>

                  {/* Cards Grid */}
                  <div className="p-3 bg-[#FAF9F5]/40">
                    {stageLeads.length === 0 ? (
                      <div className="py-4 text-center text-xs text-[#8B8D85]">
                        No leads in this stage
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {stageLeads.map((lead) => {
                          const nextFollowUp = lead.followUps[0];
                          return (
                            <Link
                              key={lead.id}
                              href={`/leads/${lead.id}`}
                              className="block p-3 depth-card depth-card-interactive border border-[#E7E5DE] hover:border-[#D0DEC4] rounded-lg text-xs group bg-white transition"
                            >
                              <div className="flex items-start justify-between gap-1 mb-1.5">
                                <span className="font-semibold text-[#111210] group-hover:text-[#405B48] truncate">
                                  {lead.contact.name}
                                </span>
                                <span className="text-[10px] text-[#4B4D46] bg-[#F2F0EB] px-1.5 py-0.5 rounded font-normal flex-shrink-0 depth-badge">
                                  {lead.source.replace("_", " ").toLowerCase()}
                                </span>
                              </div>

                              <div className="text-[11px] text-[#4B4D46] flex items-center gap-1.5 mb-1.5">
                                <Phone className="w-3 h-3 opacity-60 flex-shrink-0" />
                                <span className="truncate">{lead.contact.phone}</span>
                              </div>

                              {lead.propertyInterests.length > 0 && (
                                <div className="text-[11px] text-[#111210] mb-2 truncate">
                                  <span className="text-[#63655D]">Interest: </span>
                                  <span className="font-medium">{lead.propertyInterests[0].property.name}</span>
                                  {lead.propertyInterests.length > 1 && (
                                    <span className="text-[#4B4D46]"> +{lead.propertyInterests.length - 1}</span>
                                  )}
                                </div>
                              )}

                              {lead.budgetMax && (
                                <div className="text-[11px] font-medium text-[#111210] mb-2 tabular-nums">
                                  Budget: {formatCurrency(Number(lead.budgetMax))}
                                </div>
                              )}

                              <div className="pt-2 border-t border-[#F2F0EB] flex items-center justify-between text-[10px] text-[#4B4D46]">
                                <span className="truncate">{lead.assignedTo?.name || "Unassigned"}</span>
                                {nextFollowUp && (
                                  <span className="text-[#986C2D] font-medium flex items-center gap-1 truncate">
                                    <Calendar className="w-2.5 h-2.5" />
                                    {formatDate(nextFollowUp.dueDate)}
                                  </span>
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Kanban Pipeline View (Scrollable horizontally on small screens) */
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-3.5 min-w-[1280px]">
              {STAGES.map((col) => {
                const stageLeads = filteredLeads.filter((l) => l.stage === col.id);
                return (
                  <div
                    key={col.id}
                    className="w-[280px] flex-shrink-0 bg-[#FAF9F5] border border-[#E7E5DE] rounded flex flex-col max-h-[750px]"
                  >
                    {/* Column Header */}
                    <div className="px-3 py-2.5 border-b border-[#E7E5DE] bg-white flex items-center justify-between rounded-t">
                      <span className="text-xs font-semibold text-[#111210] truncate">
                        {col.label}
                      </span>
                      <span className="text-[11px] font-mono text-[#4B4D46] bg-[#F2F0EB] px-1.5 py-0.2 rounded border border-[#E7E5DE]">
                        {stageLeads.length}
                      </span>
                    </div>

                    {/* Cards List */}
                    <div className="p-2 space-y-2.5 overflow-y-auto flex-1">
                      {stageLeads.length === 0 ? (
                        <div className="py-8 text-center text-[11px] text-[#63655D]">
                          No leads in this stage
                        </div>
                      ) : (
                        stageLeads.map((lead) => {
                          const nextFollowUp = lead.followUps[0];
                          return (
                            <Link
                              key={lead.id}
                              href={`/leads/${lead.id}`}
                              className="block p-3 depth-card depth-card-interactive border border-[#E7E5DE] hover:border-[#D0DEC4] rounded-lg text-xs group bg-white"
                            >
                              <div className="flex items-start justify-between gap-1 mb-1.5">
                                <span className="font-medium text-[#111210] group-hover:text-[#405B48] truncate">
                                  {lead.contact.name}
                                </span>
                                <span className="text-[10px] text-[#4B4D46] bg-[#F2F0EB] px-1.5 py-0.5 rounded font-normal flex-shrink-0 depth-badge">
                                  {lead.source.replace("_", " ").toLowerCase()}
                                </span>
                              </div>

                              <div className="text-[11px] text-[#4B4D46] flex items-center gap-1.5 mb-1.5">
                                <Phone className="w-3 h-3 opacity-60 flex-shrink-0" />
                                <span className="truncate">{lead.contact.phone}</span>
                              </div>

                              {lead.propertyInterests.length > 0 && (
                                <div className="text-[11px] text-[#111210] mb-2 truncate">
                                  <span className="text-[#63655D]">Interest: </span>
                                  {lead.propertyInterests[0].property.name}
                                  {lead.propertyInterests.length > 1 && (
                                    <span className="text-[#4B4D46]"> +{lead.propertyInterests.length - 1}</span>
                                  )}
                                </div>
                              )}

                              {lead.budgetMax && (
                                <div className="text-[11px] font-medium text-[#111210] mb-2 tabular-nums">
                                  Budget: {formatCurrency(Number(lead.budgetMax))}
                                </div>
                              )}

                              <div className="pt-2 border-t border-[#F2F0EB] flex items-center justify-between text-[10px] text-[#4B4D46]">
                                <span className="truncate">{lead.assignedTo?.name || "Unassigned"}</span>
                                {nextFollowUp && (
                                  <span className="text-[#986C2D] font-medium flex items-center gap-1 truncate">
                                    <Calendar className="w-2.5 h-2.5" />
                                    {formatDate(nextFollowUp.dueDate)}
                                  </span>
                                )}
                              </div>
                            </Link>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : (
        /* Operational Data Table View with 3D Elevation */
        <div className="depth-card border border-[#E7E5DE] rounded-lg overflow-hidden">
          {/* Bulk Selection Bar */}
          {selectedLeadIds.length > 0 && (
            <div className="bg-[#EDF2EC] px-4 py-2 border-b border-[#D6E0D4] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#2C4233]">
                  {selectedLeadIds.length} lead{selectedLeadIds.length > 1 ? "s" : ""} selected
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLeadIds([])}
                  className="text-[#63655D] hover:underline text-[11px]"
                >
                  Deselect all
                </button>
              </div>

              {isOwner && (
                <div className="flex items-center gap-2">
                  <span className="text-[#4B4D46] text-[11px]">Assign To:</span>
                  <select
                    value={bulkAssignStaffId}
                    onChange={(e) => setBulkAssignStaffId(e.target.value)}
                    className="bg-white border border-[#D6E0D4] rounded px-2 py-1 text-xs text-[#111210]"
                  >
                    <option value="">-- Select Staff --</option>
                    <option value="ROUND_ROBIN">Even Round-Robin Distribution</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={bulkAssignLoading || !bulkAssignStaffId}
                    onClick={handleBulkAssign}
                    className="px-3 py-1 bg-[#405B48] hover:bg-[#344A3A] text-white rounded text-xs font-medium transition disabled:opacity-50"
                  >
                    {bulkAssignLoading ? "Assigning..." : "Apply Assignment"}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
                <tr>
                  <th className="py-2.5 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={
                        filteredLeads.length > 0 &&
                        selectedLeadIds.length === filteredLeads.length
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedLeadIds(filteredLeads.map((l) => l.id));
                        } else {
                          setSelectedLeadIds([]);
                        }
                      }}
                    />
                  </th>
                  <th className="py-2.5 px-4 font-medium">Buyer Contact</th>
                  <th className="py-2.5 px-4 font-medium">Stage</th>
                  <th className="py-2.5 px-4 font-medium">Interested Units</th>
                  <th className="py-2.5 px-4 font-medium">Budget / Preference</th>
                  <th className="py-2.5 px-4 font-medium">Source</th>
                  <th className="py-2.5 px-4 font-medium">Assigned Staff</th>
                  <th className="py-2.5 px-4 font-medium">Next Action</th>
                  <th className="py-2.5 px-4 font-medium text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5DE]">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-xs text-[#4B4D46]">
                      No lead records match the active filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      className="hover:bg-[#FAF9F5] transition-colors group"
                    >
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedLeadIds.includes(lead.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedLeadIds((prev) => [...prev, lead.id]);
                            } else {
                              setSelectedLeadIds((prev) => prev.filter((id) => id !== lead.id));
                            }
                          }}
                        />
                      </td>
                      <td className="py-3 px-4">
                        <Link
                          href={`/leads/${lead.id}`}
                          className="font-medium text-[#111210] group-hover:text-[#405B48]"
                        >
                          {lead.contact.name}
                        </Link>
                        <div className="text-[11px] text-[#4B4D46] flex items-center gap-1">
                          <Phone className="w-3 h-3 opacity-60" />
                          <span>{lead.contact.phone}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <StatusBadge status={lead.stage} />
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        {lead.propertyInterests.length > 0 ? (
                          <span>
                            {lead.propertyInterests[0].property.name}
                            {lead.propertyInterests.length > 1 && (
                              <span className="text-[#63655D] block text-[10px]">
                                +{lead.propertyInterests.length - 1} more
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-[#63655D]">Any / Unlinked</span>
                        )}
                      </td>

                      <td className="py-3 px-4 tabular-nums text-[#111210]">
                        {lead.budgetMax ? formatCurrency(Number(lead.budgetMax)) : "-"}
                        {lead.preferredConfig && (
                          <span className="block text-[11px] text-[#4B4D46]">
                            {lead.preferredConfig}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        <span className="bg-[#F2F0EB] px-1.5 py-0.5 rounded text-[11px]">
                          {lead.source.replace("_", " ").toLowerCase()}
                        </span>
                        {lead.sourceDetail && (
                          <span className="text-[10px] text-[#63655D] block truncate max-w-[120px]">
                            {lead.sourceDetail}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        {lead.assignedTo?.name || "Unassigned"}
                      </td>

                      <td className="py-3 px-4 text-[#111210]">
                        {lead.followUps[0] ? (
                          <div>
                            <span className="font-medium text-[#986C2D]">
                              {formatDate(lead.followUps[0].dueDate)}
                            </span>
                            <span className="text-[11px] text-[#4B4D46] block truncate max-w-[140px]">
                              {lead.followUps[0].description}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#A5423B]">No action set</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right text-[11px] text-[#63655D]">
                        {formatDate(lead.updatedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
