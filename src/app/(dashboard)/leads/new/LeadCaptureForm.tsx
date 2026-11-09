"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, Phone, Search } from "lucide-react";

interface LeadCaptureFormProps {
  staff: { id: string; name: string }[];
  properties: { id: string; name: string; askingPrice: any; type: string; locality: string }[];
  existingContacts: { id: string; name: string; phone: string; email: string | null; type: string }[];
  currentUserId: string;
  isOwner: boolean;
}

export function LeadCaptureForm({
  staff,
  properties,
  existingContacts,
  currentUserId,
  isOwner,
}: LeadCaptureFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Contact selection or new contact
  const [useExistingContact, setUseExistingContact] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState<any[]>([]);

  // Lead fields
  const [source, setSource] = useState("PHONE_CALL");
  const [sourceDetail, setSourceDetail] = useState("");
  const [stage, setStage] = useState("NEW_LEAD");
  const [assignedToId, setAssignedToId] = useState(currentUserId);
  const [interestedType, setInterestedType] = useState("FLAT");
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<string[]>([]);
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [preferredLocation, setPreferredLocation] = useState("");
  const [preferredConfig, setPreferredConfig] = useState("2 BHK");
  const [buyingTimeline, setBuyingTimeline] = useState("1_TO_3_MONTHS");
  const [purposeOfPurchase, setPurposeOfPurchase] = useState("SELF_USE");
  const [notes, setNotes] = useState("");

  // Initial Follow-up
  const [scheduleFollowUp, setScheduleFollowUp] = useState(true);
  const [followUpDate, setFollowUpDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [followUpType, setFollowUpType] = useState("CALL");
  const [followUpDesc, setFollowUpDesc] = useState("Initial qualification and requirement gathering");

  // Duplicate contact detection based on phone
  useEffect(() => {
    if (useExistingContact || !phone || phone.length < 6) {
      setDuplicateWarning([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/contacts/check-duplicate?phone=${encodeURIComponent(phone)}`);
        const data = await res.json();
        if (data.contacts && data.contacts.length > 0) {
          setDuplicateWarning(data.contacts);
        } else {
          setDuplicateWarning([]);
        }
      } catch (e) {
        console.error(e);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [phone, useExistingContact]);

  const toggleProperty = (id: string) => {
    if (selectedPropertyIds.includes(id)) {
      setSelectedPropertyIds(selectedPropertyIds.filter((p) => p !== id));
    } else {
      setSelectedPropertyIds([...selectedPropertyIds, id]);
    }
  };

  const handleSelectDuplicateContact = (c: any) => {
    setSelectedContactId(c.id);
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email || "");
    setUseExistingContact(true);
    setDuplicateWarning([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload: any = {
        source,
        sourceDetail: sourceDetail || null,
        stage,
        assignedToId,
        interestedType,
        propertyIds: selectedPropertyIds,
        budgetMin: budgetMin || null,
        budgetMax: budgetMax || null,
        preferredLocation: preferredLocation || null,
        preferredConfig,
        buyingTimeline,
        purposeOfPurchase,
        notes: notes || null,
      };

      if (useExistingContact && selectedContactId) {
        payload.contactId = selectedContactId;
      } else {
        if (!name.trim() || !phone.trim()) {
          throw new Error("Contact name and phone number are required.");
        }
        payload.name = name.trim();
        payload.phone = phone.trim();
        payload.email = email.trim() || null;
      }

      if (scheduleFollowUp && followUpDate) {
        payload.initialFollowUpDate = followUpDate;
        payload.initialFollowUpType = followUpType;
        payload.initialFollowUpDesc = followUpDesc;
      }

      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create lead");

      router.push(`/leads/${data.lead.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-xs">
      {error && (
        <div className="p-3 rounded bg-[#FBF1F0] border border-[#EFC5C2] text-[#A5423B] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Section 1: Contact Identity */}
      <div className="space-y-3 pb-5 border-b border-[#E7E5DE]">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
            1. Buyer Contact Details
          </h2>
          <button
            type="button"
            onClick={() => {
              setUseExistingContact(!useExistingContact);
              setDuplicateWarning([]);
            }}
            className="text-xs text-[#405B48] hover:underline cursor-pointer"
          >
            {useExistingContact ? "Enter New Contact" : "Select Existing Contact"}
          </button>
        </div>

        {useExistingContact ? (
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Select Contact *
            </label>
            <select
              value={selectedContactId}
              onChange={(e) => setSelectedContactId(e.target.value)}
              required
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            >
              <option value="">-- Choose existing contact --</option>
              {existingContacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone}) - {c.type}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Vikram Malhotra"
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
                Email Address (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="buyer@example.com"
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
              />
            </div>
          </div>
        )}

        {/* Duplicate Contact Warning Box */}
        {duplicateWarning.length > 0 && (
          <div className="p-3 bg-[#F9F4EB] border border-[#E8D9BD] rounded text-xs space-y-2">
            <div className="flex items-center gap-1.5 text-[#86591C] font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Matching contact phone found in database:</span>
            </div>
            <div className="space-y-1">
              {duplicateWarning.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between bg-white p-2 rounded border border-[#E8D9BD]"
                >
                  <div>
                    <span className="font-medium text-[#111210]">{c.name}</span>
                    <span className="text-[#4B4D46] ml-1.5">({c.phone})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectDuplicateContact(c)}
                    className="px-2.5 py-1 text-[11px] bg-[#EDF2EC] text-[#2C4233] hover:bg-[#D0DEC4] rounded font-medium"
                  >
                    Reuse this Contact
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Source & Assignment */}
      <div className="space-y-3 pb-5 border-b border-[#E7E5DE]">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
          2. Where Did This Lead Come From & Who Manages It
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Lead Source *
            </label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="PHONE_CALL">Phone Call</option>
              <option value="WALK_IN">Walk-in</option>
              <option value="WEBSITE">Website Form</option>
              <option value="META_ADS">Meta (Facebook/Instagram) Ads</option>
              <option value="REFERRAL">Referral</option>
              <option value="PROPERTY_PORTAL">Property Portal</option>
              <option value="SOCIAL_MEDIA">Social Media</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Source Detail / Campaign Name
            </label>
            <input
              type="text"
              value={sourceDetail}
              onChange={(e) => setSourceDetail(e.target.value)}
              placeholder="e.g. FB Baner Luxury Campaign"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Assigned Staff Member *
            </label>
            <select
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              disabled={!isOwner}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] disabled:opacity-70"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Section 3: Buyer Preferences & Units */}
      <div className="space-y-3 pb-5 border-b border-[#E7E5DE]">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
          3. Property Interest & Buyer Qualification
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Interested Type
            </label>
            <select
              value={interestedType}
              onChange={(e) => setInterestedType(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="FLAT">Flat / Apartment</option>
              <option value="LAND">Land Parcel</option>
              <option value="BUILDING">Full Building</option>
              <option value="RENTAL_PROPERTY">Rental Unit</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Configuration
            </label>
            <input
              type="text"
              value={preferredConfig}
              onChange={(e) => setPreferredConfig(e.target.value)}
              placeholder="e.g. 2 BHK, 3 BHK or 2 Acres"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Budget Max (INR)
            </label>
            <input
              type="number"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              placeholder="e.g. 12500000"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Buying Timeline
            </label>
            <select
              value={buyingTimeline}
              onChange={(e) => setBuyingTimeline(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="IMMEDIATE">Immediate (Under 30 days)</option>
              <option value="1_TO_3_MONTHS">1 to 3 Months</option>
              <option value="3_TO_6_MONTHS">3 to 6 Months</option>
              <option value="EXPLORING">Exploring / Long-term</option>
            </select>
          </div>
        </div>

        {/* Link Specific Property Units */}
        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1.5">
            Link Specific Property Units (Multi-select)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
            {properties.map((p) => {
              const selected = selectedPropertyIds.includes(p.id);
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => toggleProperty(p.id)}
                  className={`p-2 rounded text-left border flex items-center justify-between transition ${
                    selected
                      ? "bg-[#EDF2EC] border-[#D0DEC4] text-[#2C4233]"
                      : "bg-white border-[#E7E5DE] text-[#111210] hover:bg-[#F2F0EB]"
                  }`}
                >
                  <span className="truncate pr-2 font-medium">{p.name}</span>
                  {selected && <Check className="w-3.5 h-3.5 flex-shrink-0 text-[#405B48]" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 4: Initial Follow-up Reminder */}
      <div className="space-y-3 pb-5 border-b border-[#E7E5DE]">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
            4. Initial Follow-up Schedule
          </h2>
          <label className="flex items-center gap-2 cursor-pointer text-xs text-[#111210]">
            <input
              type="checkbox"
              checked={scheduleFollowUp}
              onChange={(e) => setScheduleFollowUp(e.target.checked)}
              className="rounded border-[#E7E5DE] text-[#405B48]"
            />
            Schedule immediate follow-up task
          </label>
        </div>

        {scheduleFollowUp && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
                Action Type *
              </label>
              <select
                value={followUpType}
                onChange={(e) => setFollowUpType(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
              >
                <option value="CALL">Phone Call</option>
                <option value="SITE_VISIT">Site Visit</option>
                <option value="WHATSAPP_MANUAL">WhatsApp Manual</option>
                <option value="MEETING">In-person Meeting</option>
                <option value="DOCUMENT_COLLECTION">Document Collection</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
                Due Date & Time *
              </label>
              <input
                type="datetime-local"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                required={scheduleFollowUp}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
                Follow-up Description
              </label>
              <input
                type="text"
                value={followUpDesc}
                onChange={(e) => setFollowUpDesc(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Submit Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:bg-[#FAF9F5] text-xs font-medium transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded bg-[#405B48] hover:bg-[#344A3A] text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
        >
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Save & View Lead</span>
        </button>
      </div>
    </form>
  );
}
