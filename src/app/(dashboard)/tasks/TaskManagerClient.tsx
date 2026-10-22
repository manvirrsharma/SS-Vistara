"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Check, Clock, Building, User } from "lucide-react";

export function TaskManagerClient({
  tasks,
  staff,
  properties,
  contacts,
  deals,
  currentUser,
  statusFilter,
  priorityFilter,
}: any) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedToId, setAssignedToId] = useState(currentUser.id);
  const [priority, setPriority] = useState("NORMAL");
  const [dueDate, setDueDate] = useState(new Date().toISOString().split("T")[0]);
  const [propertyId, setPropertyId] = useState("");
  const [contactId, setContactId] = useState("");
  const [dealId, setDealId] = useState("");

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          assignedToId: assignedToId || null,
          priority,
          dueDate: dueDate ? new Date(dueDate) : null,
          propertyId: propertyId || null,
          contactId: contactId || null,
          dealId: dealId || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create task");

      setShowModal(false);
      setTitle("");
      setDescription("");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusToggle = async (task: any, newStatus: string) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter / Action Bar */}
      <div className="bg-white border border-[#E7E5DE] rounded p-3 flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        <form className="flex flex-wrap items-center gap-2" method="GET">
          <select
            name="status"
            defaultValue={statusFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            name="priority"
            defaultValue={priorityFilter}
            className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High Priority</option>
            <option value="NORMAL">Normal Priority</option>
            <option value="LOW">Low Priority</option>
          </select>

          <button
            type="submit"
            className="px-3 py-1.5 bg-[#F2F0EB] hover:bg-[#E7E5DE] text-xs font-medium rounded text-[#111210] transition cursor-pointer"
          >
            Filter
          </button>
        </form>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center justify-center px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] text-xs font-medium transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          <span>New Task</span>
        </button>
      </div>

      {/* Clean Tasks Table */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium w-8"></th>
                <th className="py-2.5 px-4 font-medium">Task & Context</th>
                <th className="py-2.5 px-4 font-medium">Due Date</th>
                <th className="py-2.5 px-4 font-medium">Priority</th>
                <th className="py-2.5 px-4 font-medium">Assigned Staff</th>
                <th className="py-2.5 px-4 font-medium text-right">Status Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#4B4D46]">
                    No action items match the selected filter.
                  </td>
                </tr>
              ) : (
                tasks.map((task: any) => {
                  const isCompleted = task.status === "COMPLETED";
                  return (
                    <tr
                      key={task.id}
                      className={`hover:bg-[#FAF9F5] transition-colors ${
                        isCompleted ? "opacity-60 bg-[#FAF9F5]" : ""
                      }`}
                    >
                      <td className="py-3 px-4">
                        <button
                          onClick={() =>
                            handleStatusToggle(
                              task,
                              isCompleted ? "PENDING" : "COMPLETED"
                            )
                          }
                          className={`w-4 h-4 rounded border flex items-center justify-center transition cursor-pointer ${
                            isCompleted
                              ? "bg-[#405B48] border-[#405B48] text-white"
                              : "border-[#DDD9CE] hover:border-[#405B48] text-transparent"
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </td>

                      <td className="py-3 px-4">
                        <div
                          className={`font-medium text-[#111210] ${
                            isCompleted ? "line-through text-[#63655D]" : ""
                          }`}
                        >
                          {task.title}
                        </div>
                        {task.description && (
                          <div className="text-[11px] text-[#4B4D46] mt-0.5 line-clamp-1">
                            {task.description}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-[11px] text-[#63655D] mt-0.5">
                          {task.property && (
                            <span>Property: {task.property.name}</span>
                          )}
                          {task.property && task.contact && <span>&bull;</span>}
                          {task.contact && (
                            <span>Client: {task.contact.name} ({task.contact.phone})</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        {formatDate(task.dueDate)}
                      </td>

                      <td className="py-3 px-4">
                        <StatusBadge status={task.priority} />
                      </td>

                      <td className="py-3 px-4 text-[#4B4D46]">
                        {task.assignedTo?.name || "Unassigned"}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusToggle(task, e.target.value)}
                          className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2 py-1 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Task Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E5DE] rounded max-w-lg w-full p-5 space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">
              Create Agency Action Item / Task
            </h3>

            <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Call client for site visit confirmation"
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Additional context or agenda..."
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  />
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  >
                    <option value="LOW">Low</option>
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Assigned Staff</label>
                  <select
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  >
                    {staff.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[#E7E5DE]">
                <div>
                  <label className="block text-[11px] text-[#4B4D46] font-medium mb-1">
                    Related Property (Optional)
                  </label>
                  <select
                    value={propertyId}
                    onChange={(e) => setPropertyId(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  >
                    <option value="">None</option>
                    {properties.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-[#4B4D46] font-medium mb-1">
                    Related Contact (Optional)
                  </label>
                  <select
                    value={contactId}
                    onChange={(e) => setContactId(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  >
                    <option value="">None</option>
                    {contacts.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7E5DE]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] text-[#4B4D46] hover:bg-[#FAF9F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] font-medium cursor-pointer"
                >
                  {loading ? "Creating..." : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
