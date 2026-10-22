"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Check, Clock, Calendar, User, Phone, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";
import Link from "next/link";

export function FollowUpsQueueClient({
  followUps,
  staff,
  currentUser,
  currentView,
  statusFilter,
  actionFilter,
}: any) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(currentView || "all");
  const [selectedFollowUp, setSelectedFollowUp] = useState<any | null>(null);
  const [outcomeNotes, setOutcomeNotes] = useState("");
  const [scheduleNext, setScheduleNext] = useState(false);
  const [nextDate, setNextDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [nextActionType, setNextActionType] = useState("CALL");
  const [nextDesc, setNextDesc] = useState("");
  const [loading, setLoading] = useState(false);

  // Quick complete action
  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFollowUp) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/follow-ups/${selectedFollowUp.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "COMPLETED",
          outcomeNotes: outcomeNotes || "Follow-up completed",
          nextFollowUpDate: scheduleNext && nextDate ? nextDate : undefined,
          nextActionType: scheduleNext ? nextActionType : undefined,
          nextDescription: scheduleNext ? nextDesc : undefined,
        }),
      });

      if (!res.ok) throw new Error("Failed to complete task");
      setSelectedFollowUp(null);
      setOutcomeNotes("");
      setScheduleNext(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/follow-ups/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      router.refresh();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  // Filter tasks locally based on views
  const filteredList = followUps.filter((task: any) => {
    const taskDate = new Date(task.dueDate);
    if (activeTab === "mine") {
      if (task.assignedToId !== currentUser.id) return false;
    } else if (activeTab === "today") {
      if (task.status !== "PENDING" || taskDate < startOfToday || taskDate > endOfToday) return false;
    } else if (activeTab === "overdue") {
      if (task.status !== "PENDING" || taskDate >= startOfToday) return false;
    } else if (activeTab === "upcoming") {
      if (task.status !== "PENDING" || taskDate <= endOfToday) return false;
    } else if (activeTab === "completed") {
      if (task.status !== "COMPLETED") return false;
    }

    if (actionFilter && actionFilter !== "ALL" && task.actionType !== actionFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Operational Work Queue Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5DE] pb-2">
        <div className="flex items-center gap-1">
          {[
            { id: "all", label: "All Tasks" },
            { id: "mine", label: "My Follow-ups" },
            { id: "today", label: "Today's Tasks" },
            { id: "overdue", label: "Overdue" },
            { id: "upcoming", label: "Upcoming" },
            { id: "completed", label: "Completed History" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition cursor-pointer ${
                activeTab === tab.id
                  ? "bg-[#EDF2EC] text-[#2C4233] font-semibold"
                  : "text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          href="/leads"
          className="text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
        >
          View Sales Funnel &rarr;
        </Link>
      </div>

      {/* Clean Compact Tasks Table */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Action & Due Date</th>
                <th className="py-2.5 px-4 font-medium">Buyer Contact & Lead</th>
                <th className="py-2.5 px-4 font-medium">Assigned Staff</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-xs text-[#4B4D46]">
                    No follow-up tasks match this view filter.
                  </td>
                </tr>
              ) : (
                filteredList.map((task: any) => {
                  const isOverdue =
                    task.status === "PENDING" && new Date(task.dueDate) < startOfToday;
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-[#FAF9F5] transition-colors group text-xs"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#111210] flex items-center gap-1.5">
                          <span>{task.description}</span>
                          <span className="text-[10px] text-[#4B4D46] bg-[#F2F0EB] px-1.5 py-0.2 rounded font-normal">
                            {task.actionType}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#4B4D46] flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 opacity-60" />
                          <span className={isOverdue ? "text-[#A5423B] font-medium" : ""}>
                            Due: {formatDate(task.dueDate)} {isOverdue && "(Overdue)"}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {task.lead ? (
                          <div>
                            <Link
                              href={`/leads/${task.lead.id}`}
                              className="font-medium text-[#111210] hover:text-[#405B48]"
                            >
                              {task.lead.contact.name}
                            </Link>
                            <span className="text-[#4B4D46] block text-[11px]">
                              {task.lead.contact.phone}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[#63655D]">General Task</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        {task.assignedTo?.name || "Unassigned"}
                      </td>

                      <td className="py-3 px-4">
                        <StatusBadge status={task.status} />
                      </td>

                      <td className="py-3 px-4 text-right">
                        {task.status === "PENDING" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedFollowUp(task);
                              setNextDesc(`Follow up with ${task.lead?.contact?.name || "client"}`);
                            }}
                            className="inline-flex items-center px-2.5 py-1 text-xs rounded border border-[#D0DEC4] bg-[#EDF2EC] text-[#2C4233] hover:bg-[#D8E6CC] font-medium cursor-pointer"
                          >
                            <Check className="w-3 h-3 mr-1" />
                            Complete
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#4B4D46]">
                            {task.completedAt ? formatDate(task.completedAt) : "Done"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Completion Modal */}
      {selectedFollowUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]">
          <div className="bg-white rounded border border-[#E7E5DE] p-6 max-w-md w-full text-xs shadow-lg space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">
              Complete Follow-up: {selectedFollowUp.description}
            </h3>

            <form onSubmit={handleComplete} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
                  Outcome & Discussion Notes
                </label>
                <textarea
                  rows={3}
                  value={outcomeNotes}
                  onChange={(e) => setOutcomeNotes(e.target.value)}
                  placeholder="What was discussed, agreed or next steps..."
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded p-2 text-xs"
                />
              </div>

              <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-[#111210]">
                  <input
                    type="checkbox"
                    checked={scheduleNext}
                    onChange={(e) => setScheduleNext(e.target.checked)}
                    className="rounded border-[#E7E5DE] text-[#405B48]"
                  />
                  Schedule next follow-up action
                </label>

                {scheduleNext && (
                  <div className="space-y-2 pt-2 border-t border-[#E7E5DE]">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-[#4B4D46] mb-0.5">
                          Action Type
                        </label>
                        <select
                          value={nextActionType}
                          onChange={(e) => setNextActionType(e.target.value)}
                          className="w-full bg-white border border-[#E7E5DE] rounded px-2 py-1 text-xs"
                        >
                          <option value="CALL">Phone Call</option>
                          <option value="SITE_VISIT">Site Visit</option>
                          <option value="WHATSAPP_MANUAL">WhatsApp Manual</option>
                          <option value="MEETING">Meeting</option>
                          <option value="DOCUMENT_COLLECTION">Document Collection</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#4B4D46] mb-0.5">
                          Due Date & Time
                        </label>
                        <input
                          type="datetime-local"
                          value={nextDate}
                          onChange={(e) => setNextDate(e.target.value)}
                          className="w-full bg-white border border-[#E7E5DE] rounded px-2 py-1 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#4B4D46] mb-0.5">
                        Description
                      </label>
                      <input
                        type="text"
                        value={nextDesc}
                        onChange={(e) => setNextDesc(e.target.value)}
                        placeholder="e.g. Call regarding loan progress"
                        className="w-full bg-white border border-[#E7E5DE] rounded px-2 py-1 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedFollowUp(null)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 rounded bg-[#405B48] text-white font-medium"
                >
                  {loading ? "Saving..." : "Save & Complete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
