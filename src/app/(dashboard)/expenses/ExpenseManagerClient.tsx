"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Edit2, Filter, X } from "lucide-react";

const DEFAULT_CATEGORIES = [
  "Marketing & Advertising",
  "Site Signboards & Hoardings",
  "Fuel & Client Travel Allowance",
  "Legal & Document Verification",
  "Office & Administrative",
  "Printing & Collateral",
  "Client Refreshments",
  "Other Operational",
];

export function ExpenseManagerClient({
  initialExpenses,
  properties,
  deals,
  projects,
  categories,
  staffUsers,
  currentUser,
  userScope,
}: any) {
  const router = useRouter();

  // Filter states
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedStaff, setSelectedStaff] = useState("ALL");

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editExpenseId, setEditExpenseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Form states
  const [category, setCategory] = useState("Marketing & Advertising");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [dealId, setDealId] = useState("");
  const [status, setStatus] = useState("APPROVED");

  // Filtered expenses computed client-side for rapid response
  const filteredExpenses = useMemo(() => {
    return initialExpenses.filter((exp: any) => {
      // Date filter
      if (startDate && new Date(exp.date) < new Date(startDate)) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setUTCHours(23, 59, 59, 999);
        if (new Date(exp.date) > end) return false;
      }

      // Category filter
      if (selectedCategory !== "ALL" && exp.category !== selectedCategory) return false;

      // Project filter
      if (selectedProject !== "ALL") {
        if (exp.property?.projectId !== selectedProject) return false;
      }

      // Staff filter
      if (selectedStaff !== "ALL") {
        if (exp.createdById !== selectedStaff) return false;
      }

      return true;
    });
  }, [initialExpenses, startDate, endDate, selectedCategory, selectedProject, selectedStaff]);

  const openCreateModal = () => {
    setIsEditing(false);
    setEditExpenseId(null);
    setCategory("Marketing & Advertising");
    setAmount("");
    setDate(new Date().toISOString().split("T")[0]);
    setDescription("");
    setPropertyId("");
    setDealId("");
    setStatus("APPROVED");
    setShowModal(true);
  };

  const openEditModal = (exp: any) => {
    setIsEditing(true);
    setEditExpenseId(exp.id);
    setCategory(exp.category);
    setAmount(exp.amount.toString());
    setDate(new Date(exp.date).toISOString().split("T")[0]);
    setDescription(exp.description);
    setPropertyId(exp.propertyId || "");
    setDealId(exp.dealId || "");
    setStatus(exp.status || "APPROVED");
    setShowModal(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const url = isEditing ? `/api/expenses/${editExpenseId}` : "/api/expenses";
      const method = isEditing ? "PUT" : "POST";

      const payload: any = {
        category,
        amount: parseFloat(amount),
        date: new Date(date),
        description,
        propertyId: propertyId || null,
        dealId: dealId || null,
      };

      if (isEditing) {
        payload.status = status;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save expense");

      setShowModal(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error saving expense");
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setSelectedCategory("ALL");
    setSelectedProject("ALL");
    setSelectedStaff("ALL");
  };

  const hasActiveFilters =
    startDate || endDate || selectedCategory !== "ALL" || selectedProject !== "ALL" || selectedStaff !== "ALL";

  const allCategoryNames = useMemo(() => {
    const list = new Set([...DEFAULT_CATEGORIES, ...categories.map((c: any) => c.name)]);
    return Array.from(list);
  }, [categories]);

  return (
    <div className="space-y-4">
      {/* Filters Strip */}
      <div className="bg-white border border-[#E7E5DE] rounded p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-[#4B4D46] mb-1 font-medium">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
            />
          </div>

          <div>
            <label className="block text-[#4B4D46] mb-1 font-medium">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
            />
          </div>

          <div>
            <label className="block text-[#4B4D46] mb-1 font-medium">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="ALL">All Categories</option>
              {allCategoryNames.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[#4B4D46] mb-1 font-medium">Project</label>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </div>

          {userScope === "ALL" && staffUsers.length > 0 ? (
            <div>
              <label className="block text-[#4B4D46] mb-1 font-medium">Creator</label>
              <select
                value={selectedStaff}
                onChange={(e) => setSelectedStaff(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
              >
                <option value="ALL">All Staff</option>
                {staffUsers.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-end">
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center text-xs text-[#A5423B] hover:underline pb-1.5"
                >
                  <X className="w-3.5 h-3.5 mr-1" />
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>

        {hasActiveFilters && userScope === "ALL" && (
          <div className="mt-2.5 pt-2 border-t border-[#E7E5DE] flex justify-end">
            <button
              onClick={clearFilters}
              className="inline-flex items-center text-xs text-[#A5423B] hover:underline"
            >
              <X className="w-3.5 h-3.5 mr-1" />
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Action Strip */}
      <div className="flex justify-between items-center">
        <span className="text-xs text-[#4B4D46]">
          Showing {filteredExpenses.length} of {initialExpenses.length} records
        </span>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] text-xs font-medium transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          <span>Record Expense</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium">Description</th>
                <th className="py-2.5 px-4 font-medium">Project / Property</th>
                <th className="py-2.5 px-4 font-medium">Recorded By</th>
                <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                <th className="py-2.5 px-4 font-medium text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#4B4D46]">
                    No expense records matching the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp: any) => {
                  const canEdit =
                    userScope === "ALL" || exp.createdById === currentUser.id;

                  return (
                    <tr key={exp.id} className="hover:bg-[#FAF9F5] transition-colors">
                      <td className="py-3 px-4 text-[#4B4D46] whitespace-nowrap">
                        {formatDate(exp.date)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-medium text-[#111210] bg-[#F2F0EB] px-2 py-0.5 rounded border border-[#E7E5DE]">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#111210] font-medium max-w-xs">
                        {exp.description}
                      </td>
                      <td className="py-3 px-4 text-[#4B4D46]">
                        {exp.property?.project?.name ? (
                          <span>
                            <span className="text-[#111210] font-medium">
                              {exp.property.project.name}
                            </span>
                            {exp.property.name && (
                              <span className="block text-[11px] text-[#63655D]">
                                {exp.property.name}
                              </span>
                            )}
                          </span>
                        ) : exp.property?.name ? (
                          exp.property.name
                        ) : (
                          <span className="text-[#63655D] italic">General Overhead</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#4B4D46]">
                        {exp.createdBy?.name || "Staff"}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium text-[#A5423B]">
                        {formatCurrency(Number(exp.amount))}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {canEdit && (
                          <button
                            onClick={() => openEditModal(exp)}
                            className="inline-flex items-center px-2 py-1 text-[11px] text-[#405B48] hover:text-[#344A3A] hover:bg-[#F2F0EB] rounded transition"
                          >
                            <Edit2 className="w-3 h-3 mr-1" />
                            Edit
                          </button>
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

      {/* Record / Edit Expense Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E5DE] rounded max-w-md w-full p-5 space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">
              {isEditing ? "Edit Expense Record" : "Record Agency Expense"}
            </h3>

            <form onSubmit={handleSaveExpense} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                >
                  {allCategoryNames.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">
                  Description / Purpose *
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Printed brochures for Horizon Heights"
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">
                  Related Property (Optional)
                </label>
                <select
                  value={propertyId}
                  onChange={(e) => setPropertyId(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                >
                  <option value="">None / General Agency Overhead</option>
                  {properties.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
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
                  {loading ? "Saving..." : isEditing ? "Update Expense" : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
