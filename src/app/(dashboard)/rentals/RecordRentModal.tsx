"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Receipt } from "lucide-react";

interface RecordRentModalProps {
  agreements: any[];
  properties: any[];
  tenants: any[];
  staff: any[];
  currentUserId: string;
  currentMonth: number;
  currentYear: number;
}

export function RecordRentModal({
  agreements,
  properties,
  tenants,
  staff,
  currentUserId,
  currentMonth,
  currentYear,
}: RecordRentModalProps) {
  const router = useRouter();
  const [openPaymentModal, setOpenPaymentModal] = useState(false);
  const [openAgreementModal, setOpenAgreementModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Record Payment Form State
  const [selectedAgreementId, setSelectedAgreementId] = useState(agreements[0]?.id || "");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [referenceNote, setReferenceNote] = useState("");

  // Create Agreement Form State
  const [propertyId, setPropertyId] = useState(properties[0]?.id || "");
  const [tenantId, setTenantId] = useState(tenants[0]?.id || "");
  const [assignedToId, setAssignedToId] = useState(currentUserId);
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 365 * 86400000).toISOString().split("T")[0]
  );
  const [monthlyRent, setMonthlyRent] = useState("");
  const [securityDeposit, setSecurityDeposit] = useState("");
  const [rentDueDay, setRentDueDay] = useState("5");
  const [notes, setNotes] = useState("");

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/rentals/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rentalAgreementId: selectedAgreementId,
          amountPaid: parseFloat(amountPaid),
          paymentDate: new Date(paymentDate),
          paymentMethod,
          referenceNote,
          periodMonth: currentMonth,
          periodYear: currentYear,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record rent collection");

      setOpenPaymentModal(false);
      setAmountPaid("");
      setReferenceNote("");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/rentals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          tenantId,
          assignedToId,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          monthlyRent: parseFloat(monthlyRent),
          securityDeposit: securityDeposit ? parseFloat(securityDeposit) : null,
          rentDueDay: parseInt(rentDueDay, 10),
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create rental agreement");

      setOpenAgreementModal(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setOpenAgreementModal(true)}
        className="inline-flex items-center px-3 py-1.5 rounded border border-[#E7E5DE] bg-white hover:bg-[#FAF9F5] text-xs font-medium text-[#111210] transition cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5 mr-1 text-[#4B4D46]" />
        <span>New Lease Agreement</span>
      </button>

      <button
        onClick={() => setOpenPaymentModal(true)}
        disabled={agreements.length === 0}
        className="inline-flex items-center px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] text-xs font-medium transition disabled:opacity-50 cursor-pointer"
      >
        <Receipt className="w-3.5 h-3.5 mr-1.5" />
        <span>Record Rent Payment</span>
      </button>

      {/* Record Rent Collection Modal */}
      {openPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E5DE] rounded max-w-md w-full p-5 space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">
              Record Rent Payment ({currentMonth}/{currentYear})
            </h3>

            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">
                  Rental Property & Tenant *
                </label>
                <select
                  required
                  value={selectedAgreementId}
                  onChange={(e) => setSelectedAgreementId(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                >
                  {agreements.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.property.name} &mdash; {a.tenant.name} (Rent: ₹{Number(a.monthlyRent)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">
                    Amount Collected (₹) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder="e.g. 15000"
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Payment Date</label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                >
                  <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                  <option value="BANK_TRANSFER">Bank IMPS / NEFT Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CASH">Cash</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">
                  Reference / Transaction Note
                </label>
                <input
                  type="text"
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  placeholder="Txn ID, receipt #, or partial balance note"
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7E5DE]">
                <button
                  type="button"
                  onClick={() => setOpenPaymentModal(false)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] text-[#4B4D46] hover:bg-[#FAF9F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] font-medium cursor-pointer"
                >
                  {loading ? "Recording..." : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Agreement Modal */}
      {openAgreementModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E5DE] rounded max-w-lg w-full p-5 space-y-4">
            <h3 className="text-sm font-medium text-[#111210]">
              Register New Rental Lease Agreement
            </h3>

            <form onSubmit={handleCreateAgreement} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Property *</label>
                  <select
                    required
                    value={propertyId}
                    onChange={(e) => {
                      setPropertyId(e.target.value);
                      const sel = properties.find((p) => p.id === e.target.value);
                      if (sel?.monthlyRent) setMonthlyRent(sel.monthlyRent.toString());
                    }}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Tenant *</label>
                  <select
                    required
                    value={tenantId}
                    onChange={(e) => setTenantId(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  >
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.phone})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">
                    Monthly Rent (₹) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">
                    Security Deposit (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Due Day of Mo</label>
                  <input
                    type="number"
                    min="1"
                    max="28"
                    value={rentDueDay}
                    onChange={(e) => setRentDueDay(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  />
                </div>

                <div>
                  <label className="block text-[#4B4D46] font-medium mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#4B4D46] font-medium mb-1">Agreement Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Terms, notice period, maintenance responsibility..."
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7E5DE]">
                <button
                  type="button"
                  onClick={() => setOpenAgreementModal(false)}
                  className="px-3 py-1.5 rounded border border-[#E7E5DE] text-[#4B4D46] hover:bg-[#FAF9F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] font-medium cursor-pointer"
                >
                  {loading ? "Creating..." : "Save Agreement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
