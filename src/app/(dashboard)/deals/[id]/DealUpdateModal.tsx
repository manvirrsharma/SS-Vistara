"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit2 } from "lucide-react";
import { Modal } from "@/components/Modal";

export function DealUpdateModal({
  deal,
  isOwner,
}: {
  deal: any;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [status, setStatus] = useState(deal.status);
  const [agreedPrice, setAgreedPrice] = useState(deal.agreedPrice || "");
  const [tokenAmount, setTokenAmount] = useState(deal.tokenAmount || "");
  const [expectedCommission, setExpectedCommission] = useState(deal.expectedCommission || "");
  const [commissionReceived, setCommissionReceived] = useState(deal.commissionReceived || "");
  const [notes, setNotes] = useState(deal.notes || "");

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`/api/deals/${deal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          agreedPrice: agreedPrice ? parseFloat(agreedPrice) : null,
          tokenAmount: tokenAmount ? parseFloat(tokenAmount) : null,
          expectedCommission: expectedCommission ? parseFloat(expectedCommission) : null,
          commissionReceived: commissionReceived ? parseFloat(commissionReceived) : null,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update deal");

      setOpen(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] text-xs font-medium transition cursor-pointer"
      >
        <Edit2 className="w-3.5 h-3.5 mr-1.5" />
        <span>Update Deal Stage</span>
      </button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Update Deal Status & Financials"
      >
        <form onSubmit={handleUpdate} className="space-y-3 text-xs">
          <div>
            <label className="block text-[#4B4D46] font-medium mb-1">Deal Stage *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="ENQUIRY">Enquiry</option>
              <option value="SITE_VISIT">Site Visit</option>
              <option value="NEGOTIATION">Negotiation</option>
              <option value="BOOKED">Booked (Token Received)</option>
              <option value="CLOSED">Closed (Completed)</option>
              <option value="CANCELLED">Cancelled (Release Property)</option>
            </select>
            {status === "CANCELLED" && (
              <p className="mt-1 text-[11px] text-[#986C2D]">
                Cancelling releases this property back to Available status for other buyers.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#4B4D46] font-medium mb-1">
                Agreed Final Price (₹)
              </label>
              <input
                type="number"
                value={agreedPrice}
                onChange={(e) => setAgreedPrice(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[#4B4D46] font-medium mb-1">
                Token Received (₹)
              </label>
              <input
                type="number"
                value={tokenAmount}
                onChange={(e) => setTokenAmount(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[#4B4D46] font-medium mb-1">
                Expected Commission (₹)
              </label>
              <input
                type="number"
                value={expectedCommission}
                onChange={(e) => setExpectedCommission(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[#4B4D46] font-medium mb-1">
                Commission Received (₹)
              </label>
              <input
                type="number"
                value={commissionReceived}
                onChange={(e) => setCommissionReceived(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#4B4D46] font-medium mb-1">Notes / Progress</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E7E5DE]">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-1.5 rounded border border-[#E7E5DE] text-[#4B4D46] hover:bg-[#FAF9F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] font-medium cursor-pointer"
            >
              {loading ? "Updating..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
