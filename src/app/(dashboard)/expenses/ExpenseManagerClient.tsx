"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus } from "lucide-react";

export function ExpenseManagerClient({
  expenses,
  properties,
  deals,
  currentUser,
}: any) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [category, setCategory] = useState("Marketing & Advertising");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [dealId, setDealId] = useState("");

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          amount: parseFloat(amount),
          date: new Date(date),
          description,
          propertyId: propertyId || null,
          dealId: dealId || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record expense");

      setShowModal(false);
      setAmount("");
      setDescription("");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] text-xs font-medium transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          <span>Record Expense</span>
        </button>
      </div>

      <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium">Description</th>
                <th className="py-2.5 px-4 font-medium">Related Property</th>
                <th className="py-2.5 px-4 font-medium">Recorded By</th>
                <th className="py-2.5 px-4 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DE]">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#4B4D46]">
                    No agency expenses recorded.
                  </td>
                </tr>
              ) : (
                expenses.map((exp: any) => (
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
                      {exp.property?.name || "-"}
                    </td>
                    <td className="py-3 px-4 text-[#4B4D46]">
                      {exp.createdBy?.name || "Staff"}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-[#A5423B]">
                      {formatCurrency(Number(exp.amount))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Expense Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E5DE] rounded max-w-md w-full p-5 space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">Record Agency Expense</h3>

            <form onSubmit={handleCreateExpense} className="space-y-3 text-xs">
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
                  <label className="block text-[#4B4D46] font-medium mb-1">Date</label>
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
                  <option value="Marketing & Advertising">Marketing & Advertising</option>
                  <option value="Site Signboards & Hoardings">Site Signboards & Hoardings</option>
                  <option value="Fuel & Client Travel Allowance">Fuel & Client Travel Allowance</option>
                  <option value="Legal & Document Verification">Legal & Document Verification</option>
                  <option value="Office & Administrative">Office & Administrative</option>
                  <option value="Other">Other Operational</option>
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
                  <option value="">None / General</option>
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
                  {loading ? "Recording..." : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
