"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface ProjectFormProps {
  initialData?: any;
  staff: { id: string; name: string }[];
  currentUserId: string;
}

export function ProjectForm({ initialData, staff, currentUserId }: ProjectFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initialData?.name || "");
  const [code, setCode] = useState(initialData?.code || "");
  const [builderName, setBuilderName] = useState(initialData?.builderName || "");
  const [builderPhone, setBuilderPhone] = useState(initialData?.builderPhone || "");
  const [builderEmail, setBuilderEmail] = useState(initialData?.builderEmail || "");
  const [address, setAddress] = useState(initialData?.address || "");
  const [locality, setLocality] = useState(initialData?.locality || "");
  const [city, setCity] = useState(initialData?.city || "Pune");
  const [state, setState] = useState(initialData?.state || "Maharashtra");
  const [pincode, setPincode] = useState(initialData?.pincode || "");
  const [mapLocation, setMapLocation] = useState(initialData?.mapLocation || "");
  const [propertyType, setPropertyType] = useState(initialData?.propertyType || "BUILDING");
  const [configInput, setConfigInput] = useState(
    initialData?.configurations ? initialData.configurations.join(", ") : "1 BHK, 2 BHK, 3 BHK"
  );
  const [priceMin, setPriceMin] = useState(initialData?.priceMin || "");
  const [priceMax, setPriceMax] = useState(initialData?.priceMax || "");
  const [possessionStatus, setPossessionStatus] = useState(initialData?.possessionStatus || "Under Construction");
  const [reraNumber, setReraNumber] = useState(initialData?.reraNumber || "");
  const [amenitiesInput, setAmenitiesInput] = useState(
    initialData?.amenities ? initialData.amenities.join(", ") : "Gymnasium, Clubhouse, Swimming Pool, 24/7 Security"
  );
  const [brochureUrl, setBrochureUrl] = useState(initialData?.brochureUrl || "");
  const [projectContact, setProjectContact] = useState(initialData?.projectContact || "");
  const [contactPhone, setContactPhone] = useState(initialData?.contactPhone || "");
  const [status, setStatus] = useState(initialData?.status || "ACTIVE");
  const [assignedToId, setAssignedToId] = useState(initialData?.assignedToId || currentUserId);
  const [notes, setNotes] = useState(initialData?.notes || "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const configurations = configInput
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);

      const amenities = amenitiesInput
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);

      const payload = {
        name,
        code,
        builderName,
        builderPhone,
        builderEmail,
        address,
        locality,
        city,
        state,
        pincode,
        mapLocation,
        propertyType,
        configurations,
        priceMin: priceMin ? parseFloat(priceMin) : null,
        priceMax: priceMax ? parseFloat(priceMax) : null,
        possessionStatus,
        reraNumber,
        amenities,
        brochureUrl,
        projectContact,
        contactPhone,
        status,
        assignedToId,
        notes,
      };

      const url = initialData?.id ? `/api/projects/${initialData.id}` : "/api/projects";
      const method = initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save project");

      router.push(`/projects/${data.project.id}`);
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

      {/* Basic Project Master Details */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46] border-b border-[#E7E5DE] pb-2">
          1. Project Identification
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Project Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Horizon Heights Tower A"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Project Code * (Unique)
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. PRJ-BANER-01"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs font-mono text-[#111210] uppercase focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Developer / Builder Name
            </label>
            <input
              type="text"
              value={builderName}
              onChange={(e) => setBuilderName(e.target.value)}
              placeholder="e.g. Horizon Developers Ltd"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Developer Contact Phone
            </label>
            <input
              type="text"
              value={builderPhone}
              onChange={(e) => setBuilderPhone(e.target.value)}
              placeholder="+91 98220 00000"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Developer Email
            </label>
            <input
              type="email"
              value={builderEmail}
              onChange={(e) => setBuilderEmail(e.target.value)}
              placeholder="contact@horizondevelopers.com"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Location Specs */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46] border-b border-[#E7E5DE] pb-2">
          2. Location & Address Details
        </h2>

        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
            Site Address *
          </label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Plot 45, Sector 2, Baner-Pashan Link Road"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Locality *
            </label>
            <input
              type="text"
              required
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="Baner"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              City *
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Pune"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              State
            </label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Maharashtra"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Postal Code
            </label>
            <input
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="411045"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
            Google Maps Link / URL
          </label>
          <input
            type="url"
            value={mapLocation}
            onChange={(e) => setMapLocation(e.target.value)}
            placeholder="https://maps.google.com/?q=..."
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>
      </div>

      {/* Property Configurations, Pricing & RERA */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46] border-b border-[#E7E5DE] pb-2">
          3. Inventory Configurations & Pricing
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Project Type
            </label>
            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="BUILDING">Residential Building / Tower</option>
              <option value="FLAT">Flat Wing</option>
              <option value="LAND">Plotted Layout / Land Parcel</option>
              <option value="RENTAL_PROPERTY">Commercial / Co-living</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Configurations (comma-separated)
            </label>
            <input
              type="text"
              value={configInput}
              onChange={(e) => setConfigInput(e.target.value)}
              placeholder="e.g. 2 BHK, 3 BHK, 4 BHK Penthouse"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Possession Status
            </label>
            <input
              type="text"
              value={possessionStatus}
              onChange={(e) => setPossessionStatus(e.target.value)}
              placeholder="e.g. Ready to Move, Dec 2026"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Minimum Price (₹)
            </label>
            <input
              type="number"
              step="10000"
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
              placeholder="8500000"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Maximum Price (₹)
            </label>
            <input
              type="number"
              step="10000"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
              placeholder="15000000"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              MahaRERA Registration Number
            </label>
            <input
              type="text"
              value={reraNumber}
              onChange={(e) => setReraNumber(e.target.value)}
              placeholder="P52100012345"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] font-mono focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
            Amenities (comma-separated)
          </label>
          <input
            type="text"
            value={amenitiesInput}
            onChange={(e) => setAmenitiesInput(e.target.value)}
            placeholder="e.g. Club House, Infinity Pool, Children Play Area, EV Charging"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
            Digital Brochure Link / Cloud Storage URL
          </label>
          <input
            type="url"
            value={brochureUrl}
            onChange={(e) => setBrochureUrl(e.target.value)}
            placeholder="https://agency.com/storage/brochures/horizon-heights.pdf"
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
          />
        </div>
      </div>

      {/* Operational Agency Settings */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46] border-b border-[#E7E5DE] pb-2">
          4. Agency Status & Assignment
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Project Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="ACTIVE">Active (Available for Lead Recommending)</option>
              <option value="ON_HOLD">On Hold (Mandate Under Review)</option>
              <option value="CLOSED">Closed (Completely Sold Out / Ended)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Account Manager / Assigned Staff
            </label>
            <select
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              On-Site Project Representative
            </label>
            <input
              type="text"
              value={projectContact}
              onChange={(e) => setProjectContact(e.target.value)}
              placeholder="e.g. Manoj Kulkarni (Sales Exec)"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
            Internal Operations Remarks / Exclusive Agreement Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Exclusive agreement mandate details, builder commission agreements, slot timings..."
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white resize-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E7E5DE]">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 text-xs font-medium text-[#4B4D46] hover:text-[#111210] bg-[#F2F0EB] hover:bg-[#E7E5DE] rounded transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
        >
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {initialData?.id ? "Update Project Master" : "Create Project Master"}
        </button>
      </div>
    </form>
  );
}
