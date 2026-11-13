"use client";

import React, { useState, useEffect } from "react";
import {
  PhoneCall,
  X,
  CheckCircle2,
  Clock,
  Calendar,
  AlertCircle,
  FileText,
  Smartphone,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Sparkles,
} from "lucide-react";

export interface NativeCallSession {
  leadId?: string;
  contactId?: string;
  name: string;
  phone: string;
  project?: string;
  stage?: string;
}

interface NativeCallModalProps {
  session: NativeCallSession | null;
  isOpen: boolean;
  onClose: () => void;
  onCallLogged?: (data: any) => void;
}

const CALL_OUTCOMES = [
  { id: "POSITIVE_INTERESTED", label: "Positive / Interested", color: "bg-emerald-50 border-emerald-300 text-emerald-800" },
  { id: "CALLBACK_REQUESTED", label: "Callback Requested", color: "bg-blue-50 border-blue-300 text-blue-800" },
  { id: "BUSY", label: "Line Busy", color: "bg-amber-50 border-amber-300 text-amber-800" },
  { id: "NOT_REACHABLE", label: "Not Reachable", color: "bg-amber-50 border-amber-300 text-amber-800" },
  { id: "SWITCH_OFF", label: "Switched Off", color: "bg-rose-50 border-rose-300 text-rose-800" },
  { id: "NOT_INTERESTED", label: "Not Interested", color: "bg-slate-100 border-slate-300 text-slate-700" },
  { id: "WRONG_NUMBER", label: "Wrong Number", color: "bg-red-50 border-red-300 text-red-800" },
  { id: "REQUIREMENT_CLOSED", label: "Requirement Closed", color: "bg-purple-50 border-purple-300 text-purple-800" },
];

export function NativeCallModal({
  session,
  isOpen,
  onClose,
  onCallLogged,
}: NativeCallModalProps) {
  const [outcome, setOutcome] = useState("POSITIVE_INTERESTED");
  const [notes, setNotes] = useState("");
  const [interestLevel, setInterestLevel] = useState("HIGH");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [nextFollowUpAction, setNextFollowUpAction] = useState("CALL");
  const [callTimer, setCallTimer] = useState(0);
  const [isDialed, setIsDialed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  // Trigger tel: URI to open Windows Phone Link / Mobile Dialer immediately upon opening
  useEffect(() => {
    if (isOpen && session?.phone) {
      const cleanPhone = session.phone.replace(/[^\d+]/g, "");
      // Trigger dialer
      try {
        window.location.href = `tel:${cleanPhone}`;
      } catch (e) {
        console.warn("Could not auto-trigger tel:", e);
      }
      setIsDialed(true);
      setCallTimer(0);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, session?.phone]);

  // Call timer simulation
  useEffect(() => {
    let interval: any = null;
    if (isOpen) {
      interval = setInterval(() => {
        setCallTimer((prev) => prev + 1);
      }, 1000);
    } else {
      setCallTimer(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOpen]);

  if (!isOpen || !session) return null;

  const cleanPhone = session.phone.replace(/[^\d+]/g, "");
  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainingSecs = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSecs.toString().padStart(2, "0")}`;
  };

  const handleRedial = () => {
    try {
      window.location.href = `tel:${cleanPhone}`;
    } catch (e) {
      console.warn("Redial error:", e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (session.leadId) {
        // Post directly to call logging API
        const res = await fetch(`/api/leads/${session.leadId}/calls`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            outcome,
            callTime: callTimer,
            notes: notes ? `${notes} [Call Duration: ${formatTime(callTimer)}]` : `Call made via SIM/Phone Link (${formatTime(callTimer)})`,
            interestLevel,
            nextFollowUpDate: outcome === "CALLBACK_REQUESTED" || nextFollowUpDate ? nextFollowUpDate : undefined,
            nextFollowUpAction,
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to log call outcome to CRM.");
        }
      }

      setSuccessMsg("Call logged successfully in CRM!");
      if (onCallLogged) {
        onCallLogged({
          leadId: session.leadId,
          outcome,
          notes,
          duration: callTimer,
          nextFollowUpDate,
        });
      }

      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to save call record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden my-auto">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-xs shadow-inner">
              <Smartphone className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base leading-tight">Native SIM / Phone Link Calling</h3>
                <span className="bg-emerald-400/30 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider border border-white/20">
                  Zero Cost
                </span>
              </div>
              <p className="text-xs text-white/80">
                Dialing via paired mobile device or Windows Phone Link
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
            title="Close"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Customer & Call Status Card */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <span>{session.name}</span>
              {session.project && (
                <span className="text-[11px] font-semibold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                  {session.project}
                </span>
              )}
            </div>
            <div className="text-xs font-mono font-medium text-slate-600 flex items-center gap-1 mt-0.5">
              <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
              <span>{session.phone}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="text-[10px] uppercase font-bold text-slate-400">Timer</div>
              <div className="text-base font-black font-mono text-emerald-600 tabular-nums">
                {formatTime(callTimer)}
              </div>
            </div>
            <button
              type="button"
              onClick={handleRedial}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 hover:border-emerald-300 transition shadow-2xs flex items-center gap-1 text-xs font-bold"
              title="Click to redial"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Redial</span>
            </button>
          </div>
        </div>

        {/* Help collapsible: How Windows Phone Link works */}
        <div className="px-5 pt-3">
          <button
            type="button"
            onClick={() => setShowGuide(!showGuide)}
            className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" />
            <span>How does this call work? (Windows Phone Link & Mobile SIM)</span>
            {showGuide ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {showGuide && (
            <div className="mt-2 p-2.5 bg-blue-50/70 border border-blue-200/80 rounded-xl text-[11px] text-blue-900 space-y-1">
              <p>
                <strong>PC with Windows Phone Link:</strong> Clicking triggers the native Windows dialer which connects over Bluetooth/Wi-Fi to your Android/iPhone SIM.
              </p>
              <p>
                <strong>On Mobile:</strong> Opens your standard phone dialer app with the customer’s number filled in instantly.
              </p>
              <p className="text-slate-500 font-medium pt-0.5">
                No third-party telecom costs, recordings, or API limits. Unlimited free calling with your existing recharge plan.
              </p>
            </div>
          )}
        </div>

        {/* Call Feedback Messages */}
        {errorMsg && (
          <div className="mx-5 mt-3 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mx-5 mt-3 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form: Record Call Outcome & Next Steps */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              1. Call Outcome / Result <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CALL_OUTCOMES.map((item) => {
                const isSelected = outcome === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOutcome(item.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-left text-xs font-semibold transition flex items-center justify-between ${
                      isSelected
                        ? "bg-slate-900 border-slate-900 text-white shadow-2xs"
                        : `${item.color} hover:opacity-90`
                    }`}
                  >
                    <span>{item.label}</span>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interest Level (if outcome is positive or callback) */}
          {(outcome === "POSITIVE_INTERESTED" || outcome === "CALLBACK_REQUESTED") && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Client Interest Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "HIGH", label: "🔥 High", cls: "text-emerald-700 border-emerald-200 hover:bg-emerald-50" },
                  { id: "MEDIUM", label: "⚡ Medium", cls: "text-blue-700 border-blue-200 hover:bg-blue-50" },
                  { id: "LOW", label: "🌱 Low", cls: "text-slate-700 border-slate-200 hover:bg-slate-50" },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setInterestLevel(lvl.id)}
                    className={`py-1 px-2 rounded-lg border text-xs font-bold text-center transition ${
                      interestLevel === lvl.id
                        ? "bg-blue-600 border-blue-600 text-white"
                        : `${lvl.cls} bg-white`
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Follow-up Section (Required if Callback requested or optional) */}
          {(outcome === "CALLBACK_REQUESTED" || outcome === "POSITIVE_INTERESTED") && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>Schedule Next Follow-up {outcome === "CALLBACK_REQUESTED" && <span className="text-rose-600">*</span>}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Due Date & Time</label>
                  <input
                    type="datetime-local"
                    value={nextFollowUpDate}
                    onChange={(e) => setNextFollowUpDate(e.target.value)}
                    required={outcome === "CALLBACK_REQUESTED"}
                    className="w-full text-xs p-1.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Next Action</label>
                  <select
                    value={nextFollowUpAction}
                    onChange={(e) => setNextFollowUpAction(e.target.value)}
                    className="w-full text-xs p-1.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  >
                    <option value="CALL">Follow-up Call</option>
                    <option value="SITE_VISIT">Schedule Site Visit</option>
                    <option value="WHATSAPP">Send WhatsApp Details</option>
                    <option value="MEETING">Office Meeting</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span>Discussion Notes / Summary</span>
              <span className="text-[10px] text-slate-400 font-normal">Optional</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="E.g. Client interested in 2 BHK on 3rd floor, requested brochure on WhatsApp..."
              className="w-full text-xs p-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Call Outcome</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

