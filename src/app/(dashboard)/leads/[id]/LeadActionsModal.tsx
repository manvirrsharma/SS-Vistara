"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, Calendar, ArrowRight, CheckSquare, Briefcase, AlertCircle, Loader2 } from "lucide-react";

interface LeadActionsModalProps {
  lead: any;
  availableProperties: any[];
  staff: { id: string; name: string }[];
  currentUserId: string;
  isOwner: boolean;
}

export function LeadActionsModal({
  lead,
  availableProperties,
  staff,
  currentUserId,
  isOwner,
}: LeadActionsModalProps) {
  const router = useRouter();
  const [activeModal, setActiveModal] = useState<"call" | "visit" | "followup" | "stage" | "deal" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Call form state
  const [callOutcome, setCallOutcome] = useState("ANSWERED");
  const [callInterest, setCallInterest] = useState("HIGH");
  const [callNotes, setCallNotes] = useState("");
  const [callNextAction, setCallNextAction] = useState("");
  const [callNextFollowUpDate, setCallNextFollowUpDate] = useState("");

  // Site Visit form state
  const [visitPropertyId, setVisitPropertyId] = useState(
    lead.propertyInterests[0]?.property?.id || availableProperties[0]?.id || ""
  );
  const [visitDate, setVisitDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [visitStaffId, setVisitStaffId] = useState(lead.assignedToId || currentUserId);
  const [visitNotes, setVisitNotes] = useState("");

  // Follow-up form state
  const [followUpType, setFollowUpType] = useState("CALL");
  const [followUpDate, setFollowUpDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [followUpDesc, setFollowUpDesc] = useState("");
  const [followUpStaffId, setFollowUpStaffId] = useState(lead.assignedToId || currentUserId);

  // Stage change form state
  const [newStage, setNewStage] = useState(lead.stage);
  const [stageReason, setStageReason] = useState("");
  const [lostReason, setLostReason] = useState("");

  // Deal form state
  const [dealPropertyId, setDealPropertyId] = useState(
    lead.propertyInterests[0]?.property?.id || availableProperties[0]?.id || ""
  );
  const [dealType, setDealType] = useState("FLAT_SALE");
  const [dealAskingPrice, setDealAskingPrice] = useState(
    availableProperties[0]?.askingPrice ? String(availableProperties[0].askingPrice) : ""
  );
  const [dealAgreedPrice, setDealAgreedPrice] = useState("");
  const [dealTokenAmount, setDealTokenAmount] = useState("");
  const [dealExpectedCommission, setDealExpectedCommission] = useState("");
  const [dealNotes, setDealNotes] = useState("");

  const handleLogCall = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}/calls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome: callOutcome,
          interestLevel: callInterest,
          notes: callNotes,
          nextAction: callNextAction,
          nextFollowUpDate: callNextFollowUpDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log call");
      setActiveModal(null);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/site-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          propertyId: visitPropertyId,
          staffId: visitStaffId,
          scheduledDate: visitDate,
          notes: visitNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to schedule site visit");
      setActiveModal(null);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/follow-ups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          assignedToId: followUpStaffId,
          actionType: followUpType,
          dueDate: followUpDate,
          description: followUpDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create follow-up");
      setActiveModal(null);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStage = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}/stage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetStage: newStage,
          reason: stageReason,
          lostReason: newStage === "LOST_CLOSED" || newStage === "CLOSED_LOST" ? lostReason : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update stage");
      setActiveModal(null);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          propertyId: dealPropertyId,
          buyerId: lead.contact.id,
          assignedToId: lead.assignedToId || currentUserId,
          dealType,
          status: "BOOKED",
          askingPrice: parseFloat(dealAskingPrice) || 0,
          agreedPrice: dealAgreedPrice ? parseFloat(dealAgreedPrice) : null,
          tokenAmount: dealTokenAmount ? parseFloat(dealTokenAmount) : null,
          expectedCommission: dealExpectedCommission ? parseFloat(dealExpectedCommission) : null,
          notes: dealNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create deal");
      setActiveModal(null);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Quick Action Buttons */}
      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("call");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded border border-[#E7E5DE] bg-white hover:bg-[#FAF9F5] text-xs font-medium text-[#111210] transition cursor-pointer"
      >
        <Phone className="w-3.5 h-3.5 mr-1.5 text-[#405B48]" />
        Log Call
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("visit");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded border border-[#E7E5DE] bg-white hover:bg-[#FAF9F5] text-xs font-medium text-[#111210] transition cursor-pointer"
      >
        <Calendar className="w-3.5 h-3.5 mr-1.5 text-[#86591C]" />
        Schedule Visit
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("followup");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded border border-[#E7E5DE] bg-white hover:bg-[#FAF9F5] text-xs font-medium text-[#111210] transition cursor-pointer"
      >
        <CheckSquare className="w-3.5 h-3.5 mr-1.5 text-[#4B4D46]" />
        Add Follow-up
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("stage");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded border border-[#E7E5DE] bg-white hover:bg-[#FAF9F5] text-xs font-medium text-[#111210] transition cursor-pointer"
      >
        <ArrowRight className="w-3.5 h-3.5 mr-1.5 text-[#36516F]" />
        Update Stage
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("deal");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded bg-[#405B48] hover:bg-[#344A3A] text-white text-xs font-medium transition cursor-pointer"
      >
        <Briefcase className="w-3.5 h-3.5 mr-1.5" />
        Initiate Booking
      </button>

      {/* 1. Modal: Log Call */}
      {activeModal === "call" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]">
          <div className="bg-white rounded border border-[#E7E5DE] p-6 max-w-md w-full text-xs shadow-lg space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">Log Phone Call Outcome</h3>
            {error && <div className="p-2 bg-[#FBF1F0] text-[#A5423B] rounded">{error}</div>}
            <form onSubmit={handleLogCall} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Outcome *</label>
                <select
                  value={callOutcome}
                  onChange={(e) => setCallOutcome(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                >
                  <option value="ANSWERED">Answered / Connected</option>
                  <option value="NO_ANSWER">No Answer / Did Not Pick</option>
                  <option value="BUSY">Line Busy</option>
                  <option value="CALLBACK_REQUESTED">Callback Requested</option>
                  <option value="WRONG_NUMBER">Wrong Number</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Buyer Interest Level</label>
                <select
                  value={callInterest}
                  onChange={(e) => setCallInterest(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                >
                  <option value="HIGH">High (Hot)</option>
                  <option value="MEDIUM">Medium (Warm)</option>
                  <option value="LOW">Low (Cold)</option>
                  <option value="NOT_INTERESTED">Not Interested</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Call Notes</label>
                <textarea
                  rows={2}
                  value={callNotes}
                  onChange={(e) => setCallNotes(e.target.value)}
                  placeholder="Summary of discussion, requirements or objections..."
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded p-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Next Action Required</label>
                <input
                  type="text"
                  value={callNextAction}
                  onChange={(e) => setCallNextAction(e.target.value)}
                  placeholder="e.g. Schedule site visit on Saturday"
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Schedule Follow-up Date (Optional)</label>
                <input
                  type="datetime-local"
                  value={callNextFollowUpDate}
                  onChange={(e) => setCallNextFollowUpDate(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 rounded bg-[#405B48] text-white font-medium"
                >
                  {loading ? "Saving..." : "Save Call Log"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal: Schedule Site Visit */}
      {activeModal === "visit" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]">
          <div className="bg-white rounded border border-[#E7E5DE] p-6 max-w-md w-full text-xs shadow-lg space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">Schedule Property Site Visit</h3>
            {error && <div className="p-2 bg-[#FBF1F0] text-[#A5423B] rounded">{error}</div>}
            <form onSubmit={handleScheduleVisit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Property Unit *</label>
                <select
                  value={visitPropertyId}
                  onChange={(e) => setVisitPropertyId(e.target.value)}
                  required
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                >
                  {availableProperties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.locality})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Assigned Staff *</label>
                <select
                  value={visitStaffId}
                  onChange={(e) => setVisitStaffId(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Visit Notes</label>
                <textarea
                  rows={2}
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                  placeholder="Instructions, parking info, buyer expectations..."
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded p-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 rounded bg-[#405B48] text-white font-medium"
                >
                  {loading ? "Scheduling..." : "Schedule Site Visit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Modal: Add Follow-up */}
      {activeModal === "followup" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]">
          <div className="bg-white rounded border border-[#E7E5DE] p-6 max-w-md w-full text-xs shadow-lg space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">Create Follow-up Reminder</h3>
            {error && <div className="p-2 bg-[#FBF1F0] text-[#A5423B] rounded">{error}</div>}
            <form onSubmit={handleCreateFollowUp} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Action Type *</label>
                <select
                  value={followUpType}
                  onChange={(e) => setFollowUpType(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                >
                  <option value="CALL">Phone Call</option>
                  <option value="SITE_VISIT">Site Visit</option>
                  <option value="WHATSAPP_MANUAL">WhatsApp Manual</option>
                  <option value="MEETING">In-person Meeting</option>
                  <option value="DOCUMENT_COLLECTION">Document Collection</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Due Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Description *</label>
                <input
                  type="text"
                  required
                  value={followUpDesc}
                  onChange={(e) => setFollowUpDesc(e.target.value)}
                  placeholder="e.g. Check bank loan pre-approval letter"
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Assigned Staff</label>
                <select
                  value={followUpStaffId}
                  onChange={(e) => setFollowUpStaffId(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 rounded bg-[#405B48] text-white font-medium"
                >
                  {loading ? "Saving..." : "Add Follow-up"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Modal: Update Stage */}
      {activeModal === "stage" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]">
          <div className="bg-white rounded border border-[#E7E5DE] p-6 max-w-md w-full text-xs shadow-lg space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">Update Lead Funnel Stage</h3>
            {error && <div className="p-2 bg-[#FBF1F0] text-[#A5423B] rounded">{error}</div>}
            <form onSubmit={handleUpdateStage} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Select Stage *</label>
                <select
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                >
                  <option value="NEW_LEAD">1. New Lead</option>
                  <option value="ATTEMPTING_CONTACT">2. Attempting Contact</option>
                  <option value="CONTACTED">3. Contacted</option>
                  <option value="QUALIFIED">4. Qualified</option>
                  <option value="SALES_READY">5. Sales Ready</option>
                  <option value="VISIT_SCHEDULED">6. Visit Scheduled</option>
                  <option value="VISIT_COMPLETED">7. Visit Completed</option>
                  <option value="NEGOTIATION">8. Negotiation</option>
                  <option value="BOOKING_IN_PROGRESS">9. Booking In Progress</option>
                  <option value="BOOKED">10. Booked</option>
                  <option value="AGREEMENT_COLLECTIONS">11. Agreement & Collections</option>
                  <option value="POSSESSION_CLOSED">12. Possession / Closed</option>
                </select>
              </div>

              {newStage === "LOST_CLOSED" || newStage === "CLOSED_LOST" ? (
                <div>
                  <label className="block text-[11px] font-medium text-[#A5423B] mb-1">
                    Lost / Closed Reason (Mandatory) *
                  </label>
                  <input
                    type="text"
                    required
                    value={lostReason}
                    onChange={(e) => setLostReason(e.target.value)}
                    placeholder="e.g. Budget mismatch, bought competitor project, loan rejected"
                    className="w-full bg-[#FAF9F5] border border-[#EFC5C2] rounded px-3 py-2 text-xs"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
                    Transition Reason / Notes
                  </label>
                  <input
                    type="text"
                    value={stageReason}
                    onChange={(e) => setStageReason(e.target.value)}
                    placeholder="e.g. Buyer visited site and submitted price offer"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 rounded bg-[#405B48] text-white font-medium"
                >
                  {loading ? "Updating..." : "Update Stage"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal: Initiate Booking Deal */}
      {activeModal === "deal" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]">
          <div className="bg-white rounded border border-[#E7E5DE] p-6 max-w-lg w-full text-xs shadow-lg space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">Record Booking for {lead.contact.name}</h3>
            {error && <div className="p-2 bg-[#FBF1F0] text-[#A5423B] rounded">{error}</div>}
            <form onSubmit={handleCreateDeal} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Property Unit *</label>
                  <select
                    value={dealPropertyId}
                    onChange={(e) => {
                      setDealPropertyId(e.target.value);
                      const prop = availableProperties.find((p) => p.id === e.target.value);
                      if (prop?.askingPrice) setDealAskingPrice(String(prop.askingPrice));
                    }}
                    required
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                  >
                    {availableProperties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Deal Type *</label>
                  <select
                    value={dealType}
                    onChange={(e) => setDealType(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                  >
                    <option value="FLAT_SALE">Flat Sale</option>
                    <option value="LAND_SALE">Land Sale</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Asking Price (INR) *</label>
                  <input
                    type="number"
                    required
                    value={dealAskingPrice}
                    onChange={(e) => setDealAskingPrice(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Agreed Price (INR) *</label>
                  <input
                    type="number"
                    required
                    value={dealAgreedPrice}
                    onChange={(e) => setDealAgreedPrice(e.target.value)}
                    placeholder="e.g. 12200000"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Token Amount Received (INR)</label>
                  <input
                    type="number"
                    value={dealTokenAmount}
                    onChange={(e) => setDealTokenAmount(e.target.value)}
                    placeholder="e.g. 200000"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Expected Commission (INR)</label>
                  <input
                    type="number"
                    value={dealExpectedCommission}
                    onChange={(e) => setDealExpectedCommission(e.target.value)}
                    placeholder="e.g. 244000 (2%)"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">Booking Notes</label>
                <textarea
                  rows={2}
                  value={dealNotes}
                  onChange={(e) => setDealNotes(e.target.value)}
                  placeholder="Token payment reference, financing bank, loan status..."
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded p-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 rounded bg-[#405B48] text-white font-medium"
                >
                  {loading ? "Booking..." : "Confirm Booking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
