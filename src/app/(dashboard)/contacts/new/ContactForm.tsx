"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface ContactFormProps {
  staff: { id: string; name: string }[];
  currentUserId: string;
  initialData?: any;
}

export function ContactForm({ staff, currentUserId, initialData }: ContactFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initialData?.name || "");
  const [phone, setPhone] = useState(initialData?.phone || "");
  const [email, setEmail] = useState(initialData?.email || "");
  const [type, setType] = useState(initialData?.type || "BUYER");
  const [address, setAddress] = useState(initialData?.address || "");
  const [assignedToId, setAssignedToId] = useState(
    initialData?.assignedToId || currentUserId
  );
  const [notes, setNotes] = useState(initialData?.notes || "");

  const [createLead, setCreateLead] = useState(!initialData && type === "BUYER");
  const [leadSource, setLeadSource] = useState("PHONE");
  const [leadStatus, setLeadStatus] = useState("NEW");
  const [followUpDate, setFollowUpDate] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload = {
        name,
        phone,
        email: email || null,
        type,
        address: address || null,
        assignedToId: assignedToId || null,
        notes: notes || null,
        createLead: !initialData && createLead,
        leadSource,
        leadStatus,
        followUpDate: followUpDate ? new Date(followUpDate) : null,
      };

      const url = initialData?.id ? `/api/contacts/${initialData.id}` : "/api/contacts";
      const method = initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save contact");
      }

      router.push(`/contacts/${data.contact.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 text-xs">
      {error && (
        <div className="p-3 rounded bg-[#FBF1F0] border border-[#EFC5C2] text-[#A5423B]">
          {error}
        </div>
      )}

      {/* Category Buttons */}
      <div>
        <label className="block text-[11px] font-medium text-[#4B4D46] mb-1.5 uppercase tracking-wider">
          Contact Category *
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: "BUYER", label: "Buyer" },
            { id: "LANDOWNER", label: "Landowner" },
            { id: "PROPERTY_OWNER", label: "Property Owner" },
            { id: "TENANT", label: "Tenant" },
          ].map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => {
                setType(item.id);
                if (item.id === "BUYER" && !initialData) setCreateLead(true);
              }}
              className={`py-2 px-3 rounded border text-xs font-medium transition cursor-pointer text-center ${
                type === item.id
                  ? "bg-[#EDF2EC] border-[#405B48] text-[#2C4233]"
                  : "bg-white border-[#E7E5DE] text-[#4B4D46] hover:bg-[#FAF9F5]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block font-medium text-[#111210] mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ramesh Kulkarni"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        <div>
          <label className="block font-medium text-[#111210] mb-1">Phone Number *</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98000 00000"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        <div>
          <label className="block font-medium text-[#111210] mb-1">Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="client@example.com"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        <div>
          <label className="block font-medium text-[#111210] mb-1">Assigned Staff</label>
          <select
            value={assignedToId}
            onChange={(e) => setAssignedToId(e.target.value)}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="">Unassigned</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-medium text-[#111210] mb-1">Address / Location</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Locality or residential address"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48]"
          />
        </div>
      </div>

      {/* Optional Lead Pipeline creation */}
      {!initialData && (
        <div className="p-3.5 bg-[#FAF9F5] border border-[#E7E5DE] rounded space-y-3">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="leadCheck"
              checked={createLead}
              onChange={(e) => setCreateLead(e.target.checked)}
              className="rounded border-[#E7E5DE] text-[#405B48] focus:ring-[#405B48]"
            />
            <label htmlFor="leadCheck" className="font-medium text-[#111210] cursor-pointer">
              Register as Active Lead Inquiry
            </label>
          </div>

          {createLead && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] text-[#4B4D46] mb-1">Lead Source</label>
                <select
                  value={leadSource}
                  onChange={(e) => setLeadSource(e.target.value)}
                  className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210]"
                >
                  <option value="PHONE">Phone Call</option>
                  <option value="WALK_IN">Walk-in</option>
                  <option value="REFERRAL">Referral</option>
                  <option value="ONLINE">Website / Portal</option>
                  <option value="SOCIAL_MEDIA">Social Media</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#4B4D46] mb-1">Initial Status</label>
                <select
                  value={leadStatus}
                  onChange={(e) => setLeadStatus(e.target.value)}
                  className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210]"
                >
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="SITE_VISIT">Site Visit Scheduled</option>
                  <option value="NEGOTIATION">Negotiation</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#4B4D46] mb-1">Next Follow-up Date</label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <label className="block font-medium text-[#111210] mb-1">Notes & Requirements</label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Budget expectations, preferred locations, unit size..."
          className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
        />
      </div>

      <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E7E5DE]">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-3.5 py-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-1.5 rounded text-white bg-[#405B48] hover:bg-[#344A3A] transition disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Saving..." : initialData?.id ? "Update Contact" : "Create Contact"}
        </button>
      </div>
    </form>
  );
}
