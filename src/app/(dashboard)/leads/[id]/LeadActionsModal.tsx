"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Phone,
  Calendar,
  ArrowRight,
  CheckSquare,
  Briefcase,
  AlertCircle,
  Loader2,
  Building2,
  History,
} from "lucide-react";
import { Modal } from "@/components/Modal";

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
  const [activeModal, setActiveModal] = useState<
    "call" | "visit" | "followup" | "stage" | "deal" | "property" | null
  >(null);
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

  // Admin Change Property form state
  const [selectedPropIds, setSelectedPropIds] = useState<string[]>(
    lead.propertyInterests?.map((p: any) => p.property?.id || p.propertyId) || []
  );
  const [changePropertyReason, setChangePropertyReason] = useState("");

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
      setCallNotes("");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/site-visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          propertyId: visitPropertyId,
          scheduledDate: visitDate,
          staffId: visitStaffId,
          notes: visitNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to schedule visit");

      setActiveModal(null);
      setVisitNotes("");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/follow-ups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          actionType: followUpType,
          dueDate: followUpDate,
          description: followUpDesc,
          assignedToId: followUpStaffId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add follow-up");

      setActiveModal(null);
      setFollowUpDesc("");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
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
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/deals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerId: lead.contact.id,
          propertyId: dealPropertyId,
          dealType,
          askingPrice: parseFloat(dealAskingPrice),
          agreedPrice: dealAgreedPrice ? parseFloat(dealAgreedPrice) : parseFloat(dealAskingPrice),
          tokenAmount: dealTokenAmount ? parseFloat(dealTokenAmount) : null,
          expectedCommission: dealExpectedCommission ? parseFloat(dealExpectedCommission) : null,
          notes: dealNotes,
          status: "NEGOTIATION",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create deal");

      setActiveModal(null);
      router.push(`/deals/${data.deal.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleChangeProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}/property`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyIds: selectedPropIds,
          reason: changePropertyReason,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update lead properties");

      setActiveModal(null);
      setChangePropertyReason("");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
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
        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
      >
        <Phone className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
        Log Call
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("visit");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
      >
        <Calendar className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
        Schedule Visit
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("followup");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
      >
        <CheckSquare className="w-3.5 h-3.5 mr-1.5 text-slate-600" />
        Add Follow-up
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("stage");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
      >
        <ArrowRight className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
        Update Stage
      </button>

      {/* Admin Feature: Change Property in Running Lead Funnel */}
      {isOwner && (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setActiveModal("property");
          }}
          className="inline-flex items-center px-3 py-1.5 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold transition cursor-pointer"
        >
          <Building2 className="w-3.5 h-3.5 mr-1.5 text-purple-600" />
          Change Property
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          setError(null);
          setActiveModal("deal");
        }}
        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
      >
        <Briefcase className="w-3.5 h-3.5 mr-1.5" />
        Initiate Booking
      </button>

      {/* 1. Modal: Log Call */}
      <Modal
        isOpen={activeModal === "call"}
        onClose={() => setActiveModal(null)}
        title="Log Customer Call"
      >
        {error && <div className="p-2 mb-3 bg-red-50 text-red-700 rounded-lg text-xs">{error}</div>}
        <form onSubmit={handleLogCall} className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Call Outcome *</label>
            <select
              value={callOutcome}
              onChange={(e) => setCallOutcome(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            >
              <option value="ANSWERED">Answered / Spoke to Customer</option>
              <option value="NO_ANSWER">No Answer / Ringing</option>
              <option value="BUSY">Line Busy</option>
              <option value="CALLBACK_REQUESTED">Callback Requested</option>
              <option value="NOT_INTERESTED">Not Interested</option>
              <option value="WRONG_NUMBER">Wrong Number</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Interest Level</label>
            <select
              value={callInterest}
              onChange={(e) => setCallInterest(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            >
              <option value="HIGH">High (Hot buyer)</option>
              <option value="MEDIUM">Medium (Exploring)</option>
              <option value="LOW">Low (Casual)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Call Notes</label>
            <textarea
              rows={2}
              value={callNotes}
              onChange={(e) => setCallNotes(e.target.value)}
              placeholder="What did the customer say? Discussed budget, preferred floor, etc."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Next Action Required</label>
            <input
              type="text"
              value={callNextAction}
              onChange={(e) => setCallNextAction(e.target.value)}
              placeholder="e.g. Send flat brochure on WhatsApp"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Next Follow-up Date (Optional)</label>
            <input
              type="datetime-local"
              value={callNextFollowUpDate}
              onChange={(e) => setCallNextFollowUpDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Call Log"}
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. Modal: Schedule Site Visit */}
      <Modal
        isOpen={activeModal === "visit"}
        onClose={() => setActiveModal(null)}
        title="Schedule Property Visit"
      >
        {error && <div className="p-2 mb-3 bg-red-50 text-red-700 rounded-lg text-xs">{error}</div>}
        <form onSubmit={handleScheduleVisit} className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Property / Building *</label>
            <select
              required
              value={visitPropertyId}
              onChange={(e) => setVisitPropertyId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            >
              {availableProperties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.locality})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Date & Time *</label>
            <input
              type="datetime-local"
              required
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Staff Escort *</label>
            <select
              value={visitStaffId}
              onChange={(e) => setVisitStaffId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Instructions / Notes</label>
            <textarea
              rows={2}
              value={visitNotes}
              onChange={(e) => setVisitNotes(e.target.value)}
              placeholder="e.g. Meet at building gate. Customer wants to see 3rd floor 2BHK."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Saving..." : "Schedule Visit"}
            </button>
          </div>
        </form>
      </Modal>

      {/* 3. Modal: Add Follow-up */}
      <Modal
        isOpen={activeModal === "followup"}
        onClose={() => setActiveModal(null)}
        title="Add Follow-up Reminder"
      >
        {error && <div className="p-2 mb-3 bg-red-50 text-red-700 rounded-lg text-xs">{error}</div>}
        <form onSubmit={handleAddFollowUp} className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Follow-up Action *</label>
            <select
              value={followUpType}
              onChange={(e) => setFollowUpType(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            >
              <option value="CALL">Call</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="SITE_VISIT">Site Visit</option>
              <option value="MEETING">In-Person Meeting</option>
              <option value="DOCUMENT">Document Collection</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Due Date & Time *</label>
            <input
              type="datetime-local"
              required
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Description *</label>
            <input
              type="text"
              required
              value={followUpDesc}
              onChange={(e) => setFollowUpDesc(e.target.value)}
              placeholder="e.g. Check bank loan pre-approval letter"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Assigned Staff</label>
            <select
              value={followUpStaffId}
              onChange={(e) => setFollowUpStaffId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Saving..." : "Add Follow-up"}
            </button>
          </div>
        </form>
      </Modal>

      {/* 4. Modal: Update Stage */}
      <Modal
        isOpen={activeModal === "stage"}
        onClose={() => setActiveModal(null)}
        title="Update Lead Stage (12 Steps)"
      >
        {error && <div className="p-2 mb-3 bg-red-50 text-red-700 rounded-lg text-xs">{error}</div>}
        <form onSubmit={handleUpdateStage} className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Funnel Stage *</label>
            <select
              value={newStage}
              onChange={(e) => setNewStage(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800"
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
              <option value="LOST_CLOSED">Lost / Closed</option>
            </select>
          </div>

          {newStage === "LOST_CLOSED" || newStage === "CLOSED_LOST" ? (
            <div>
              <label className="block text-[11px] font-semibold text-red-600 mb-1">
                Lost Reason (Mandatory) *
              </label>
              <input
                type="text"
                required
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="e.g. Budget mismatch, bought elsewhere, loan rejected"
                className="w-full bg-slate-50 border border-red-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Notes for Stage Change (Saved in History)
              </label>
              <input
                type="text"
                value={stageReason}
                onChange={(e) => setStageReason(e.target.value)}
                placeholder="e.g. Buyer visited site and asked for cost sheet"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update Stage"}
            </button>
          </div>
        </form>
      </Modal>

      {/* 5. Modal: Admin Change Property */}
      {isOwner && (
        <Modal
          isOpen={activeModal === "property"}
          onClose={() => setActiveModal(null)}
          title="Admin: Change Property in Running Lead Funnel"
        >
          {error && <div className="p-2 mb-3 bg-red-50 text-red-700 rounded-lg text-xs">{error}</div>}
          <form onSubmit={handleChangeProperty} className="space-y-3 text-xs">
            <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-xl text-purple-900 text-xs">
              <span className="font-semibold block mb-0.5">Admin Privilege:</span>
              Switch or re-assign this buyer to a different property/building. The change and reason will be permanently recorded in the lead&apos;s activity timeline.
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Select Property / Building *
              </label>
              <select
                required
                value={selectedPropIds[0] || ""}
                onChange={(e) => setSelectedPropIds(e.target.value ? [e.target.value] : [])}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="">Select Property...</option>
                {availableProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.locality}) &bull; {p.type.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Reason for Changing Property (Saved in History) *
              </label>
              <input
                type="text"
                required
                value={changePropertyReason}
                onChange={(e) => setChangePropertyReason(e.target.value)}
                placeholder="e.g. Budget upgraded, original flat sold out, preferred Baner location"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || selectedPropIds.length === 0}
                className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold disabled:opacity-50"
              >
                {loading ? "Saving..." : "Change Property & Record History"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* 6. Modal: Initiate Deal / Booking */}
      <Modal
        isOpen={activeModal === "deal"}
        onClose={() => setActiveModal(null)}
        title="Initiate Booking / Sale"
      >
        {error && <div className="p-2 mb-3 bg-red-50 text-red-700 rounded-lg text-xs">{error}</div>}
        <form onSubmit={handleCreateDeal} className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Property Unit *</label>
            <select
              value={dealPropertyId}
              onChange={(e) => {
                setDealPropertyId(e.target.value);
                const match = availableProperties.find((p) => p.id === e.target.value);
                if (match?.askingPrice) setDealAskingPrice(String(match.askingPrice));
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            >
              {availableProperties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.locality})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Asking Price (₹) *</label>
              <input
                type="number"
                required
                value={dealAskingPrice}
                onChange={(e) => setDealAskingPrice(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Agreed Price (₹)</label>
              <input
                type="number"
                value={dealAgreedPrice}
                onChange={(e) => setDealAgreedPrice(e.target.value)}
                placeholder="Negotiated price"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Booking Advance (₹)</label>
              <input
                type="number"
                value={dealTokenAmount}
                onChange={(e) => setDealTokenAmount(e.target.value)}
                placeholder="Token advance"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Commission (₹)</label>
              <input
                type="number"
                value={dealExpectedCommission}
                onChange={(e) => setDealExpectedCommission(e.target.value)}
                placeholder="Expected earnings"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={dealNotes}
              onChange={(e) => setDealNotes(e.target.value)}
              placeholder="Terms of payment, possession date commitment, etc."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Processing..." : "Create Deal Record"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
