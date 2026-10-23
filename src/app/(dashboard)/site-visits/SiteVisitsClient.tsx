"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { StatusBadge, PageHeader } from "@/components/StatusBadge";
import { Calendar, Plus, User, MapPin, CheckCircle, XCircle, AlertCircle, Clock } from "lucide-react";
import Link from "next/link";

interface SiteVisitsClientProps {
  initialVisits: any[];
  staff: { id: string; name: string }[];
  properties: { id: string; name: string; locality: string; type: string }[];
  currentUser: any;
  statusFilter: string;
  propertyFilter: string;
}

export function SiteVisitsClient({
  initialVisits,
  staff,
  properties,
  currentUser,
  statusFilter,
  propertyFilter,
}: SiteVisitsClientProps) {
  const router = useRouter();
  const [visits, setVisits] = useState(initialVisits);
  const [selectedVisit, setSelectedVisit] = useState<any | null>(null);
  const [outcomeStatus, setOutcomeStatus] = useState("COMPLETED");
  const [buyerFeedback, setBuyerFeedback] = useState("");
  const [objections, setObjections] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  // New visit modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newLeadId, setNewLeadId] = useState("");
  const [newPropertyId, setNewPropertyId] = useState("");
  const [newStaffId, setNewStaffId] = useState(currentUser.id);
  const [newDate, setNewDate] = useState("");
  const [newMeetingPoint, setNewMeetingPoint] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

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
      setNewLeadId("");
      setNewPropertyId("");
      setNewDate("");
      setNewMeetingPoint("");
      setNewNotes("");
      router.refresh();
    } catch (err: any) {
      setFormError(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Site Visits Management"
        subtitle="Schedule customer property walkthroughs, record attendance, visitor feedback, and objections"
        actions={
          <button
            onClick={() => {
              setFormError(null);
              setShowScheduleModal(true);
            }}
            className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Schedule Site Visit
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white border border-[#E7E5DE] rounded p-3 flex flex-wrap gap-2.5 items-center justify-between">
        <form className="flex flex-wrap items-center gap-2" method="GET">
          <select
            name="status"
            defaultValue={statusFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Visit Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="PLANNED">Planned</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="NO_SHOW">Customer No-Show</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            name="propertyId"
            defaultValue={propertyFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Properties / Land</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.type})
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="px-3 py-1.5 bg-[#F2F0EB] hover:bg-[#E7E5DE] text-xs font-medium rounded text-[#111210] transition cursor-pointer"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Compact Visits Table */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Scheduled Date</th>
                <th className="py-2.5 px-4 font-medium">Lead / Buyer</th>
                <th className="py-2.5 px-4 font-medium">Property / Project</th>
                <th className="py-2.5 px-4 font-medium">Assigned Staff</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium">Feedback / Objections</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {visits.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#4B4D46]">
                    No site visits match the selected criteria.
                  </td>
                </tr>
              ) : (
                visits.map((visit) => (
                  <tr key={visit.id} className="hover:bg-[#FAF9F5] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#111210] whitespace-nowrap">
                      <div>{formatDate(visit.scheduledDate)}</div>
                      <div className="text-[11px] text-[#63655D]">
                        {new Date(visit.scheduledDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <Link
                        href={`/leads/${visit.leadId}`}
                        className="font-medium text-[#111210] hover:text-[#405B48]"
                      >
                        {visit.lead?.contact?.name}
                      </Link>
                      <div className="text-[11px] text-[#63655D]">
                        {visit.lead?.contact?.phone}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46]">
                      <div className="font-medium text-[#111210]">
                        {visit.property?.name}
                      </div>
                      <div className="text-[11px] text-[#63655D]">
                        {visit.property?.type} &bull; {visit.property?.locality}
                        {visit.property?.project && ` (${visit.property.project.code})`}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46]">
                      {visit.staff?.name || "Unassigned"}
                    </td>

                    <td className="py-3 px-4">
                      <StatusBadge status={visit.status} />
                    </td>

                    <td className="py-3 px-4 text-[#4B4D46] max-w-xs truncate">
                      {visit.buyerFeedback ? (
                        <div>
                          <span className="font-medium text-[#111210]">Feedback: </span>
                          <span>{visit.buyerFeedback}</span>
                        </div>
                      ) : visit.notes ? (
                        <span>{visit.notes}</span>
                      ) : (
                        <span className="text-[#8C8E87]">-</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {visit.status === "SCHEDULED" || visit.status === "PLANNED" || visit.status === "CONFIRMED" ? (
                        <button
                          onClick={() => {
                            setSelectedVisit(visit);
                            setOutcomeStatus("COMPLETED");
                            setBuyerFeedback(visit.buyerFeedback || "");
                            setObjections(visit.objections || "");
                            setNotes(visit.notes || "");
                          }}
                          className="px-2.5 py-1 bg-[#FAF9F5] border border-[#E7E5DE] hover:bg-[#F2F0EB] text-[#111210] rounded text-[11px] font-medium transition cursor-pointer"
                        >
                          Record Outcome
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#63655D]">Logged</span>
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
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E5DE] rounded max-w-md w-full p-5 space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">
              Record Site Visit Outcome
            </h3>
            <p className="text-xs text-[#4B4D46]">
              {selectedVisit.property?.name} with {selectedVisit.lead?.contact?.name} on {formatDate(selectedVisit.scheduledDate)}
            </p>

            <form onSubmit={handleRecordOutcome} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">Visit Status *</label>
                <select
                  value={outcomeStatus}
                  onChange={(e) => setOutcomeStatus(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                >
                  <option value="COMPLETED">Completed (Walkthrough done)</option>
                  <option value="NO_SHOW">Customer No-Show</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              {outcomeStatus === "COMPLETED" && (
                <>
                  <div>
                    <label className="block text-[#4B4D46] font-medium mb-1">
                      Customer Feedback / Interest Level
                    </label>
                    <textarea
                      rows={2}
                      value={buyerFeedback}
                      onChange={(e) => setBuyerFeedback(e.target.value)}
                      placeholder="e.g. Loved the corner unit orientation, positive interest"
                      className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                    />
                  </div>

                  <div>
                    <label className="block text-[#4B4D46] font-medium mb-1">
                      Customer Objections / Hesitations
                    </label>
                    <input
                      type="text"
                      value={objections}
                      onChange={(e) => setObjections(e.target.value)}
                      placeholder="e.g. Budget slightly stretched, asking for price discount"
                      className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">Internal Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional observations or next action"
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7E5DE]">
                <button
                  type="button"
                  onClick={() => setSelectedVisit(null)}
                  className="px-3 py-1.5 bg-[#F2F0EB] hover:bg-[#E7E5DE] text-[#111210] rounded text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 bg-[#405B48] hover:bg-[#344A3A] text-white font-medium rounded text-xs transition cursor-pointer"
                >
                  {loading ? "Saving..." : "Save Outcome"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
