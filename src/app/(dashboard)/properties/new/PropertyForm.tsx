"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Building2, Home, Layers, CheckCircle } from "lucide-react";

interface PropertyFormProps {
  buildings: { id: string; name: string }[];
  contacts: { id: string; name: string; phone: string }[];
  staff: { id: string; name: string }[];
  currentUserId: string;
  initialData?: any;
}

export function PropertyForm({
  buildings,
  contacts,
  staff,
  currentUserId,
  initialData,
}: PropertyFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"batch_building" | "single_flat" | "standalone">(
    initialData?.id ? "single_flat" : "batch_building"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Common Fields
  const [address, setAddress] = useState(initialData?.address || "");
  const [locality, setLocality] = useState(initialData?.locality || "");
  const [city, setCity] = useState(initialData?.city || "Pune");
  const [state, setState] = useState(initialData?.state || "Maharashtra");
  const [ownerId, setOwnerId] = useState(initialData?.ownerId || "");
  const [assignedToId, setAssignedToId] = useState(initialData?.assignedToId || currentUserId);
  const [exclusiveSellingActive, setExclusiveSellingActive] = useState(
    initialData?.exclusiveSellingActive || false
  );

  // Mode 1: Batch Building with Floors & Flats
  const [buildingName, setBuildingName] = useState("");
  const [floorsCount, setFloorsCount] = useState("5");
  const [flatsPerFloor, setFlatsPerFloor] = useState("4");
  const [namingPattern, setNamingPattern] = useState<"standard" | "floor_dash">("standard");
  const [defaultAskingPrice, setDefaultAskingPrice] = useState("");
  const [defaultArea, setDefaultArea] = useState("");
  const [defaultAreaUnit, setDefaultAreaUnit] = useState("sq ft");

  // Mode 2: Single Flat / Independent Property
  const [singleName, setSingleName] = useState(initialData?.name || "");
  const [singleType, setSingleType] = useState<string>(initialData?.type || "FLAT");
  const [parentBuildingId, setParentBuildingId] = useState(initialData?.parentBuildingId || "");
  const [unitNumber, setUnitNumber] = useState(initialData?.unitNumber || "");
  const [floorNumber, setFloorNumber] = useState(
    initialData?.floorNumber !== undefined && initialData?.floorNumber !== null
      ? String(initialData.floorNumber)
      : ""
  );
  const [status, setStatus] = useState(initialData?.status || "AVAILABLE");
  const [askingPrice, setAskingPrice] = useState(initialData?.askingPrice || "");
  const [monthlyRent, setMonthlyRent] = useState(initialData?.monthlyRent || "");
  const [area, setArea] = useState(initialData?.area || "");
  const [areaUnit, setAreaUnit] = useState(initialData?.areaUnit || "sq ft");
  const [description, setDescription] = useState(initialData?.description || "");

  const calculatedTotalFlats =
    mode === "batch_building"
      ? (parseInt(floorsCount, 10) || 0) * (parseInt(flatsPerFloor, 10) || 0)
      : 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "batch_building" && !initialData?.id) {
        // Submit Batch Building creation
        const payload = {
          buildingName,
          address,
          locality,
          city,
          state,
          ownerId: ownerId || null,
          assignedToId: assignedToId || null,
          floorsCount: parseInt(floorsCount, 10),
          flatsPerFloor: parseInt(flatsPerFloor, 10),
          namingPattern,
          defaultAskingPrice: defaultAskingPrice ? parseFloat(defaultAskingPrice) : null,
          defaultArea: defaultArea ? parseFloat(defaultArea) : null,
          defaultAreaUnit,
          exclusiveSellingActive,
        };

        const res = await fetch("/api/properties/batch-building", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to create building inventory");

        router.push(`/properties/${data.buildingId}`);
        router.refresh();
      } else {
        // Submit Single Flat / Independent Property (Create or Update)
        const payload = {
          name: singleName,
          type: mode === "standalone" ? singleType : "FLAT",
          parentBuildingId: mode === "single_flat" && parentBuildingId ? parentBuildingId : null,
          unitNumber: unitNumber || null,
          floorNumber: floorNumber !== "" ? parseInt(floorNumber, 10) : null,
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
          exclusiveSellingActive,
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
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-xs">
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Mode Selector (When creating new) */}
      {!initialData?.id && (
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-2 uppercase tracking-wider">
            Inventory Addition Mode
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setMode("batch_building")}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                mode === "batch_building"
                  ? "border-blue-600 bg-blue-50/50 text-blue-900 shadow-sm ring-1 ring-blue-500"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <Building2 className={`w-5 h-5 ${mode === "batch_building" ? "text-blue-600" : "text-slate-400"}`} />
                {mode === "batch_building" && <CheckCircle className="w-4 h-4 text-blue-600" />}
              </div>
              <div className="mt-2">
                <div className="font-bold text-xs">Multi-Floor Building</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Set number of floors & flats per floor (e.g. 5 floors × 4 flats)
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode("single_flat")}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                mode === "single_flat"
                  ? "border-blue-600 bg-blue-50/50 text-blue-900 shadow-sm ring-1 ring-blue-500"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <Layers className={`w-5 h-5 ${mode === "single_flat" ? "text-blue-600" : "text-slate-400"}`} />
                {mode === "single_flat" && <CheckCircle className="w-4 h-4 text-blue-600" />}
              </div>
              <div className="mt-2">
                <div className="font-bold text-xs">Individual Apartment</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Add one specific flat / unit to an existing building
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode("standalone")}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                mode === "standalone"
                  ? "border-blue-600 bg-blue-50/50 text-blue-900 shadow-sm ring-1 ring-blue-500"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <Home className={`w-5 h-5 ${mode === "standalone" ? "text-blue-600" : "text-slate-400"}`} />
                {mode === "standalone" && <CheckCircle className="w-4 h-4 text-blue-600" />}
              </div>
              <div className="mt-2">
                <div className="font-bold text-xs">Standalone / Land Plot</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Independent bungalow, land parcel or commercial unit
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* MODE 1: BATCH BUILDING FIELDS */}
      {mode === "batch_building" && !initialData?.id && (
        <div className="space-y-4 border border-blue-100 bg-blue-50/30 p-4 rounded-xl">
          <div className="flex items-center gap-2 text-blue-950 font-bold text-sm pb-2 border-b border-blue-100">
            <Building2 className="w-4 h-4 text-blue-600" />
            <span>Building & Floor Matrix Configuration</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-800 mb-1">
                Building Name / Tower Reference *
              </label>
              <input
                type="text"
                required
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                placeholder="e.g. Skyline Heights Tower A"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Floors Count */}
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Number of Floors *
              </label>
              <input
                type="number"
                min="1"
                max="100"
                required
                value={floorsCount}
                onChange={(e) => setFloorsCount(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Total storeys / levels (e.g. 5 floors)
              </span>
            </div>

            {/* Flats per Floor */}
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Number of Flats on Each Floor *
              </label>
              <input
                type="number"
                min="1"
                max="50"
                required
                value={flatsPerFloor}
                onChange={(e) => setFlatsPerFloor(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Apartments per level (e.g. 4 flats)
              </span>
            </div>

            {/* Naming Pattern */}
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Unit Numbering Style
              </label>
              <select
                value={namingPattern}
                onChange={(e: any) => setNamingPattern(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              >
                <option value="standard">Standard (Floor 1: 101, 102; Floor 2: 201, 202)</option>
                <option value="floor_dash">Dash Style (Floor 1: F1-1, F1-2; Floor 2: F2-1, F2-2)</option>
              </select>
            </div>

            {/* Default Asking Price */}
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Default Flat Price (₹) (Optional)
              </label>
              <input
                type="number"
                value={defaultAskingPrice}
                onChange={(e) => setDefaultAskingPrice(e.target.value)}
                placeholder="e.g. 6500000"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Default Flat Area */}
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div className="col-span-2">
                <label className="block font-semibold text-slate-800 mb-1">
                  Default Area per Flat
                </label>
                <input
                  type="number"
                  value={defaultArea}
                  onChange={(e) => setDefaultArea(e.target.value)}
                  placeholder="e.g. 850"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Unit</label>
                <select
                  value={defaultAreaUnit}
                  onChange={(e) => setDefaultAreaUnit(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  <option value="sq ft">sq ft</option>
                  <option value="sq m">sq m</option>
                </select>
              </div>
            </div>
          </div>

          {/* Quick Summary Pill */}
          <div className="p-3 bg-white border border-blue-200 rounded-lg flex items-center justify-between text-xs">
            <span className="text-slate-600">Generated Inventory:</span>
            <span className="font-bold text-blue-700">
              {floorsCount || 0} Floors × {flatsPerFloor || 0} Flats = {calculatedTotalFlats} Apartments (all set to &ldquo;Available&rdquo;)
            </span>
          </div>
        </div>
      )}

      {/* MODE 2 & 3: SINGLE FLAT / STANDALONE PROPERTY FIELDS */}
      {(mode !== "batch_building" || initialData?.id) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-800 mb-1">
              {mode === "single_flat" ? "Apartment Name / Unit Title *" : "Property Title *"}
            </label>
            <input
              type="text"
              required
              value={singleName}
              onChange={(e) => setSingleName(e.target.value)}
              placeholder="e.g. Flat 302, Horizon Heights"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          {mode === "single_flat" && (
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-800 mb-1">
                Parent Building
              </label>
              <select
                value={parentBuildingId}
                onChange={(e) => setParentBuildingId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              >
                <option value="">No Building Link (Standalone)</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              Floor Number
            </label>
            <input
              type="number"
              value={floorNumber}
              onChange={(e) => setFloorNumber(e.target.value)}
              placeholder="e.g. 3"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              Flat / Unit Number
            </label>
            <input
              type="text"
              value={unitNumber}
              onChange={(e) => setUnitNumber(e.target.value)}
              placeholder="e.g. 302"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Status selector: Available / Sold / Booked */}
          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              Inventory Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
            >
              <option value="AVAILABLE">Available</option>
              <option value="SOLD">Sold</option>
              <option value="BOOKED">Booked</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              Asking Price (₹)
            </label>
            <input
              type="number"
              value={askingPrice}
              onChange={(e) => setAskingPrice(e.target.value)}
              placeholder="e.g. 5500000"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      )}

      {/* COMMON LOCATION & ASSIGNMENT SECTION */}
      <div className="pt-4 border-t border-slate-200 space-y-4">
        <div className="font-semibold text-slate-700 text-xs uppercase tracking-wider">
          Location & Agency Assignment
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-800 mb-1">
              Address / Street *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Baner Road, Near Bitwise Tower"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              Locality / Neighborhood *
            </label>
            <input
              type="text"
              required
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="e.g. Baner"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">City *</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Pune"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">Assigned Staff</label>
            <select
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
            <label className="block font-semibold text-slate-800 mb-1">Owner / Landowner</label>
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            >
              <option value="">No Registered Owner</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 transition"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center px-5 py-2 rounded-xl text-white font-semibold bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/30 transition disabled:opacity-60 cursor-pointer"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
          {initialData?.id
            ? "Update Property"
            : mode === "batch_building"
            ? `Generate Building & ${calculatedTotalFlats} Flats`
            : "Save Property Record"}
        </button>
      </div>
    </form>
  );
}
