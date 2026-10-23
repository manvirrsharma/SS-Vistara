"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface PropertyFormProps {
  projects?: { id: string; name: string; code: string; status?: string }[];
  buildings: { id: string; name: string }[];
  contacts: { id: string; name: string; phone: string }[];
  staff: { id: string; name: string }[];
  currentUserId: string;
  initialData?: any;
}

export function PropertyForm({
  projects = [],
  buildings,
  contacts,
  staff,
  currentUserId,
  initialData,
}: PropertyFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [projectId, setProjectId] = useState<string>(initialData?.projectId || "");
  const [unitNumber, setUnitNumber] = useState(initialData?.unitNumber || "");
  const [floorNumber, setFloorNumber] = useState(
    initialData?.floorNumber !== undefined && initialData?.floorNumber !== null
      ? String(initialData.floorNumber)
      : ""
  );
  const [type, setType] = useState<string>(initialData?.type || "FLAT");
  const [name, setName] = useState(initialData?.name || "");
  const [parentBuildingId, setParentBuildingId] = useState(
    initialData?.parentBuildingId || ""
  );
  const [address, setAddress] = useState(initialData?.address || "");
  const [locality, setLocality] = useState(initialData?.locality || "");
  const [city, setCity] = useState(initialData?.city || "Pune");
  const [state, setState] = useState(initialData?.state || "Maharashtra");
  const [area, setArea] = useState(initialData?.area || "");
  const [areaUnit, setAreaUnit] = useState(initialData?.areaUnit || "sq ft");
  const [askingPrice, setAskingPrice] = useState(initialData?.askingPrice || "");
  const [monthlyRent, setMonthlyRent] = useState(initialData?.monthlyRent || "");
  const [ownerId, setOwnerId] = useState(initialData?.ownerId || "");
  const [assignedToId, setAssignedToId] = useState(
    initialData?.assignedToId || currentUserId
  );
  const [status, setStatus] = useState(initialData?.status || "AVAILABLE");
  const [description, setDescription] = useState(initialData?.description || "");
  const [exclusiveSellingActive, setExclusiveSellingActive] = useState(
    initialData?.exclusiveSellingActive || false
  );
  const [exclusiveAgreementStart, setExclusiveAgreementStart] = useState(
    initialData?.exclusiveAgreementStart
      ? new Date(initialData.exclusiveAgreementStart).toISOString().split("T")[0]
      : ""
  );
  const [exclusiveAgreementEnd, setExclusiveAgreementEnd] = useState(
    initialData?.exclusiveAgreementEnd
      ? new Date(initialData.exclusiveAgreementEnd).toISOString().split("T")[0]
      : ""
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload = {
        name,
        projectId: projectId || null,
        unitNumber: unitNumber || null,
        floorNumber: floorNumber !== "" ? parseInt(floorNumber, 10) : null,
        type,
        parentBuildingId: type === "FLAT" && parentBuildingId ? parentBuildingId : null,
        address,
        locality,
        city,
        state,
        area: area ? parseFloat(area) : null,
        areaUnit,
        askingPrice: askingPrice ? parseFloat(askingPrice) : null,
        monthlyRent: monthlyRent ? parseFloat(monthlyRent) : null,
        ownerId: ownerId || null,
        assignedToId: assignedToId || null,
        status,
        description,
        exclusiveSellingActive: type === "BUILDING" || type === "FLAT" ? exclusiveSellingActive : false,
        exclusiveAgreementStart: exclusiveAgreementStart ? new Date(exclusiveAgreementStart) : null,
        exclusiveAgreementEnd: exclusiveAgreementEnd ? new Date(exclusiveAgreementEnd) : null,
      };

      const url = initialData?.id ? `/api/properties/${initialData.id}` : "/api/properties";
      const method = initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save property");

      router.push(`/properties/${data.property.id}`);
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
        <div className="p-3 rounded bg-[#FBF1F0] border border-[#EFC5C2] text-[#A5423B]">
          {error}
        </div>
      )}

      {/* Property Type Selector */}
      <div>
        <label className="block text-[11px] font-medium text-[#4B4D46] mb-1.5 uppercase tracking-wider">
          Property Type *
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: "BUILDING", label: "Building" },
            { id: "FLAT", label: "Flat" },
            { id: "LAND", label: "Land Parcel" },
            { id: "RENTAL_PROPERTY", label: "Rental Unit" },
          ].map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setType(item.id)}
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
        {/* Name */}
        <div className="sm:col-span-2">
          <label className="block font-medium text-[#111210] mb-1">
            Property Reference / Title *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Flat 302, Horizon Heights or 2.5 Acre Hinjawadi Plot"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        {/* Project Master Linkage */}
        <div className="sm:col-span-2">
          <label className="block font-medium text-[#111210] mb-1">
            Linked Project Master (Optional)
          </label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="">No Project Association (Independent Property)</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.code}) {p.status && p.status !== "ACTIVE" ? `[${p.status}]` : ""}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-[#63655D] mt-0.5 block">
            Link this unit to an exclusive project master development.
          </span>
        </div>

        {/* Unit Number & Floor for Units */}
        <div>
          <label className="block font-medium text-[#111210] mb-1">
            Unit Number / Flat No
          </label>
          <input
            type="text"
            value={unitNumber}
            onChange={(e) => setUnitNumber(e.target.value)}
            placeholder="e.g. 101, 402-B, Plot-14"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        <div>
          <label className="block font-medium text-[#111210] mb-1">
            Floor Number
          </label>
          <input
            type="number"
            value={floorNumber}
            onChange={(e) => setFloorNumber(e.target.value)}
            placeholder="e.g. 1, 4, 12"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white tabular-nums"
          />
        </div>

        {/* Parent building for flats */}
        {type === "FLAT" && (
          <div className="sm:col-span-2">
            <label className="block font-medium text-[#111210] mb-1">
              Parent Building Wing (Optional)
            </label>
            <select
              value={parentBuildingId}
              onChange={(e) => setParentBuildingId(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="">Standalone Flat / No Parent Building</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Owner & Assigned Staff */}
        <div>
          <label className="block font-medium text-[#111210] mb-1">Owner Contact</label>
          <select
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="">Select registered owner...</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phone})
              </option>
            ))}
          </select>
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

        {/* Address */}
        <div className="sm:col-span-2">
          <label className="block font-medium text-[#111210] mb-1">Full Address *</label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Plot / Street / Unit number"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        <div>
          <label className="block font-medium text-[#111210] mb-1">Locality *</label>
          <input
            type="text"
            required
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="e.g. Baner, Hinjawadi"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        <div>
          <label className="block font-medium text-[#111210] mb-1">City *</label>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          />
        </div>

        {/* Area & Price */}
        <div>
          <label className="block font-medium text-[#111210] mb-1">Area Size</label>
          <input
            type="number"
            step="any"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="e.g. 1250"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48]"
          />
        </div>

        <div>
          <label className="block font-medium text-[#111210] mb-1">Area Unit</label>
          <select
            value={areaUnit}
            onChange={(e) => setAreaUnit(e.target.value)}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="sq ft">sq ft</option>
            <option value="sq yards">sq yards</option>
            <option value="acres">acres</option>
            <option value="guntha">guntha</option>
          </select>
        </div>

        {type === "RENTAL_PROPERTY" ? (
          <div>
            <label className="block font-medium text-[#111210] mb-1">Monthly Rent (₹) *</label>
            <input
              type="number"
              step="any"
              required
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
              placeholder="e.g. 25000"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48]"
            />
          </div>
        ) : (
          <div>
            <label className="block font-medium text-[#111210] mb-1">Asking Price (₹)</label>
            <input
              type="number"
              step="any"
              value={askingPrice}
              onChange={(e) => setAskingPrice(e.target.value)}
              placeholder="e.g. 8500000"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48]"
            />
          </div>
        )}

        <div>
          <label className="block font-medium text-[#111210] mb-1">Availability Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-2 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="AVAILABLE">Available</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="BOOKED">Booked</option>
            <option value="SOLD">Sold</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* Exclusive selling mandate */}
      {(type === "BUILDING" || type === "FLAT") && (
        <div className="p-3.5 bg-[#FAF9F5] border border-[#E7E5DE] rounded space-y-3">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="exclusive"
              checked={exclusiveSellingActive}
              onChange={(e) => setExclusiveSellingActive(e.target.checked)}
              className="rounded border-[#E7E5DE] text-[#405B48] focus:ring-[#405B48]"
            />
            <label htmlFor="exclusive" className="font-medium text-[#111210] cursor-pointer">
              Exclusive Agency Selling Agreement
            </label>
          </div>

          {exclusiveSellingActive && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] text-[#4B4D46] mb-1">Start Date</label>
                <input
                  type="date"
                  value={exclusiveAgreementStart}
                  onChange={(e) => setExclusiveAgreementStart(e.target.value)}
                  className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#4B4D46] mb-1">End Date</label>
                <input
                  type="date"
                  value={exclusiveAgreementEnd}
                  onChange={(e) => setExclusiveAgreementEnd(e.target.value)}
                  className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <label className="block font-medium text-[#111210] mb-1">
          Operational Notes & Description
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Amenities, facing, floor, key features, developer notes..."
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
          {loading ? "Saving..." : initialData?.id ? "Update Property" : "Save Property"}
        </button>
      </div>
    </form>
  );
}
