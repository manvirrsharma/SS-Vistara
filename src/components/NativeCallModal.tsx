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
  MessageSquare,
  Send,
  Check,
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

  // WhatsApp post-call automated state
  const [sendWhatsApp, setSendWhatsApp] = useState(true);
  const [whatsAppCustomText, setWhatsAppCustomText] = useState("");
  const [whatsAppDispatched, setWhatsAppDispatched] = useState(false);

  // Trigger tel: URI to open Windows Phone Link / Mobile Dialer immediately upon opening
  useEffect(() => {
    if (isOpen && session?.phone) {
      const cleanPhone = session.phone.replace(/[^\d+]/g, "");
      try {
        window.location.href = `tel:${cleanPhone}`;
      } catch (e) {
        console.warn("Could not auto-trigger tel:", e);
      }
      setIsDialed(true);
      setCallTimer(0);
      setErrorMsg(null);
      setSuccessMsg(null);
      setWhatsAppDispatched(false);

      // Pre-fill polite post-call follow-up template
      setWhatsAppCustomText(
        `नमस्कार ${session.name} जी,\n\nEstateCore कडून संपर्क केल्याबद्दल धन्यवाद. आपल्याशी फोनवर झालेल्या चर्चेनुसार ${session.project ? `प्रोजेक्ट '${session.project}' संदर्भातील` : "प्रोजेक्ट संदर्भातील"} माहिती व ब्रोशर सोबत जोडले आहे.\n\nअधिक माहितीसाठी आम्हाला कळवा.\n\nधन्यवाद,\nEstateCore Realty Team`
      );
    }
  }, [isOpen, session?.phone, session?.name, session?.project]);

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
        // 1. Post directly to call logging API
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

      // 2. Automated WhatsApp Follow-up Post Call
      if (sendWhatsApp && session.phone) {
        try {
          const waRes = await fetch("/api/communication/whatsapp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              phone: session.phone,
              recipientName: session.name,
              leadId: session.leadId,
              message: whatsAppCustomText,
              projectName: session.project,
            }),
          });
          const waData = await waRes.json();
          if (waData.waLink && !waData.automatedDispatch) {
            // Open WhatsApp Web or mobile app in background/tab
            window.open(waData.waLink, "_blank");
          }
          setWhatsAppDispatched(true);
        } catch (waErr) {
          console.warn("Auto WhatsApp dispatch note:", waErr);
        }
      }

      setSuccessMsg("Call logged and automated WhatsApp dispatched!");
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
      }, 1200);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to save call record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 px-5 py-3.5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-xs shadow-inner">
              <Smartphone className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm leading-tight">Call & Auto-WhatsApp</h3>
                <span className="bg-emerald-400/30 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider border border-white/20">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-white/80">
                Dialing via SIM & dispatching post-call WhatsApp message
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
            title="Close"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Scrollable Container */}
        <div className="overflow-y-auto flex-1">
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
                <div className="text-[10px] uppercase font-bold text-slate-400">Duration</div>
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
          <form id="call-outcome-form" onSubmit={handleSubmit} className="p-5 space-y-4">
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

            {/* Interest Level */}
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

            {/* Follow-up Section */}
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

            {/* AUTOMATED POST-CALL WHATSAPP DISPATCH CARD */}
            <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendWhatsApp}
                    onChange={(e) => setSendWhatsApp(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500"
                  />
                  <span className="text-xs font-bold text-emerald-900 flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    Auto-send WhatsApp Follow-up Message after call
                  </span>
                </label>
                <span className="text-[9px] font-bold px-1.5 py-0.2 bg-emerald-200/60 text-emerald-800 rounded">
                  Instant
                </span>
              </div>

              {sendWhatsApp && (
                <div className="space-y-1.5 pt-1">
                  <textarea
                    rows={3}
                    value={whatsAppCustomText}
                    onChange={(e) => setWhatsAppCustomText(e.target.value)}
                    placeholder="Enter message to send on WhatsApp..."
                    className="w-full text-xs p-2 rounded-lg border border-emerald-200 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                  />
                  <p className="text-[10px] text-emerald-700">
                    Dispatches directly to <strong>{session.phone}</strong> when call outcome is saved.
                  </p>
                </div>
              )}
            </div>

            {/* Discussion Notes */}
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
          </form>
        </div>

        {/* Sticky Footer Actions */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="call-outcome-form"
            disabled={saving}
            className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Saving & Sending...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Save Outcome & Send WhatsApp</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
