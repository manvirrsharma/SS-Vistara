"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckSquare,
  Square,
  Sparkles,
  Sliders,
  DollarSign,
  Layers,
  Save,
  Loader2,
  X,
  Search,
  Filter,
  LayoutGrid,
  List,
  ChevronDown,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export interface FlatRecord {
  id: string;
  name: string;
  unitNumber: string | null;
  floorNumber: number | null;
  status: string;
  askingPrice: number | null;
  monthlyRent: number | null;
  area: number | null;
  areaUnit: string | null;
}

interface BulkFlatsEditorProps {
  buildingId: string;
  buildingName: string;
  initialFlats: FlatRecord[];
  canEdit?: boolean;
}

export function BulkFlatsEditor({
  buildingId,
  buildingName,
  initialFlats,
  canEdit = true,
}: BulkFlatsEditorProps) {
  const router = useRouter();
  const [flats, setFlats] = useState<FlatRecord[]>(initialFlats);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [modifiedIds, setModifiedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // View mode: grid vs table
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Filters inside editor
  const [filterFloor, setFilterFloor] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Batch action bar state
  const [batchPrice, setBatchPrice] = useState("");
  const [batchStatus, setBatchStatus] = useState("");
  const [batchArea, setBatchArea] = useState("");

  // Unique floors
  const uniqueFloors = Array.from(
    new Set(initialFlats.map((f) => f.floorNumber).filter((f) => f !== null))
  ).sort((a: any, b: any) => a - b);

  // Filtered flats for display
  const displayedFlats = flats.filter((f) => {
    if (filterFloor !== "ALL" && String(f.floorNumber) !== filterFloor) return false;
    if (filterStatus !== "ALL" && f.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchUnit = f.unitNumber?.toLowerCase().includes(q);
      const matchName = f.name.toLowerCase().includes(q);
      if (!matchUnit && !matchName) return false;
    }
    return true;
  });

  // Toggle selection
  const toggleSelectAll = () => {
    if (selectedIds.size === displayedFlats.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(displayedFlats.map((f) => f.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectFloorFlats = (floor: number) => {
    const floorIds = flats.filter((f) => f.floorNumber === floor).map((f) => f.id);
    const next = new Set(selectedIds);
    floorIds.forEach((id) => next.add(id));
    setSelectedIds(next);
  };

  // Inline cell edits
  const handleFieldChange = (id: string, field: keyof FlatRecord, value: any) => {
    setFlats((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
    setModifiedIds((prev) => new Set(prev).add(id));
    setSavedSuccess(false);
  };

  // Apply batch price to selected
  const applyBatchPrice = () => {
    if (!batchPrice || selectedIds.size === 0) return;
    const num = parseFloat(batchPrice);
    if (isNaN(num)) return;

    setFlats((prev) =>
      prev.map((item) => {
        if (selectedIds.has(item.id)) {
          return { ...item, askingPrice: num };
        }
        return item;
      })
    );
    setModifiedIds((prev) => {
      const next = new Set(prev);
      selectedIds.forEach((id) => next.add(id));
      return next;
    });
    setBatchPrice("");
  };

  // Apply batch status to selected
  const applyBatchStatus = () => {
    if (!batchStatus || selectedIds.size === 0) return;

    setFlats((prev) =>
      prev.map((item) => {
        if (selectedIds.has(item.id)) {
          return { ...item, status: batchStatus };
        }
        return item;
      })
    );
    setModifiedIds((prev) => {
      const next = new Set(prev);
      selectedIds.forEach((id) => next.add(id));
      return next;
    });
    setBatchStatus("");
  };

  // Apply batch area to selected
  const applyBatchArea = () => {
    if (!batchArea || selectedIds.size === 0) return;
    const num = parseFloat(batchArea);
    if (isNaN(num)) return;

    setFlats((prev) =>
      prev.map((item) => {
        if (selectedIds.has(item.id)) {
          return { ...item, area: num };
        }
        return item;
      })
    );
    setModifiedIds((prev) => {
      const next = new Set(prev);
      selectedIds.forEach((id) => next.add(id));
      return next;
    });
    setBatchArea("");
  };

  // Save all modifications
  const handleSaveAll = async () => {
    if (modifiedIds.size === 0) return;
    setLoading(true);
    setError(null);

    try {
      const updates = flats
        .filter((f) => modifiedIds.has(f.id))
        .map((f) => ({
          id: f.id,
          unitNumber: f.unitNumber || undefined,
          floorNumber: f.floorNumber,
          askingPrice: f.askingPrice,
          monthlyRent: f.monthlyRent,
          area: f.area,
          status: f.status as any,
        }));

      const res = await fetch("/api/properties/bulk-flats", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to bulk update flats");

      setModifiedIds(new Set());
      setSavedSuccess(true);
      router.refresh();
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm space-y-0">
      {/* Premium Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-blue-500/20 text-blue-300">
              <Sliders className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-sm tracking-tight">
              Premium Bulk Flats Editor &bull; {buildingName}
            </h3>
            <span className="text-[11px] font-semibold bg-white/10 text-blue-200 px-2 py-0.5 rounded-full">
              {flats.length} Total Units
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Edit unit numbers, floors, pricing, area sizes, and available/sold statuses in a single unified sheet
          </p>
        </div>

        <div className="flex items-center gap-2">
          {modifiedIds.size > 0 && (
            <span className="text-xs font-semibold bg-amber-400 text-amber-950 px-2.5 py-1 rounded-lg animate-pulse">
              {modifiedIds.size} Unsaved Changes
            </span>
          )}

          {canEdit && (
            <button
              onClick={handleSaveAll}
              disabled={loading || modifiedIds.size === 0}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition shadow-lg ${
                modifiedIds.size > 0
                  ? "bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer shadow-emerald-500/30"
                  : "bg-white/10 text-slate-400 cursor-not-allowed"
              }`}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : savedSuccess ? (
                <Check className="w-4 h-4 text-emerald-300" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{savedSuccess ? "Saved Successfully!" : "Save All Changes"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="p-3 bg-red-50 border-b border-red-200 text-red-700 text-xs font-semibold flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Bulk Action Bar (Visible when items selected) */}
      {selectedIds.size > 0 && canEdit && (
        <div className="p-3.5 bg-blue-50/90 border-b border-blue-200 flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
              {selectedIds.size}
            </span>
            <span className="text-xs font-bold text-blue-900">Flats Selected</span>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="text-[11px] text-blue-600 hover:underline ml-1"
            >
              Clear
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Status */}
            <div className="flex items-center gap-1 bg-white border border-blue-200 rounded-lg p-1">
              <select
                value={batchStatus}
                onChange={(e) => setBatchStatus(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-transparent pr-2 focus:outline-none"
              >
                <option value="">Set Status...</option>
                <option value="AVAILABLE">Available</option>
                <option value="SOLD">Sold</option>
                <option value="BOOKED">Booked</option>
                <option value="ON_HOLD">On Hold</option>
              </select>
              <button
                type="button"
                onClick={applyBatchStatus}
                disabled={!batchStatus}
                className="px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
              >
                Apply
              </button>
            </div>

            {/* Quick Price */}
            <div className="flex items-center gap-1 bg-white border border-blue-200 rounded-lg p-1">
              <input
                type="number"
                placeholder="Set Price ₹..."
                value={batchPrice}
                onChange={(e) => setBatchPrice(e.target.value)}
                className="text-xs text-slate-800 w-28 pl-1 focus:outline-none"
              />
              <button
                type="button"
                onClick={applyBatchPrice}
                disabled={!batchPrice}
                className="px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
              >
                Apply
              </button>
            </div>

            {/* Quick Area */}
            <div className="flex items-center gap-1 bg-white border border-blue-200 rounded-lg p-1">
              <input
                type="number"
                placeholder="Set Area sq ft..."
                value={batchArea}
                onChange={(e) => setBatchArea(e.target.value)}
                className="text-xs text-slate-800 w-28 pl-1 focus:outline-none"
              />
              <button
                type="button"
                onClick={applyBatchArea}
                disabled={!batchArea}
                className="px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search & Floor Quick Selector Bar */}
      <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search flat number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={filterFloor}
            onChange={(e) => setFilterFloor(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-blue-500 font-medium"
          >
            <option value="ALL">All Floors ({uniqueFloors.length})</option>
            {uniqueFloors.map((fl: any) => (
              <option key={fl} value={String(fl)}>
                Floor {fl}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-blue-500 font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="SOLD">Sold</option>
            <option value="BOOKED">Booked</option>
            <option value="ON_HOLD">On Hold</option>
          </select>
        </div>

        {/* View Toggle & Floor Quick-Select Pills */}
        <div className="flex items-center gap-2 overflow-x-auto py-0.5">
          <div className="flex items-center p-0.5 bg-slate-200/80 rounded-lg border border-slate-300/70">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                viewMode === "grid"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Interactive Card Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                viewMode === "table"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Detailed Table View"
            >
              <List className="w-3.5 h-3.5" />
              <span>Table View</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-400 font-medium ml-1 mr-0.5 hidden sm:inline">Floor:</span>
          {uniqueFloors.map((fl: any) => (
            <button
              key={fl}
              type="button"
              onClick={() => selectFloorFlats(fl)}
              className="px-2 py-0.5 rounded bg-white hover:bg-slate-200 border border-slate-200 text-[11px] font-semibold text-slate-700 transition"
            >
              +F{fl}
            </button>
          ))}
        </div>
      </div>

      {/* View Content: Clean Grid Style or Spreadsheet Table */}
      {viewMode === "grid" ? (
        <div className="p-4 sm:p-5 bg-slate-50/60 max-h-[620px] overflow-y-auto space-y-5">
          {displayedFlats.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200">
              No flats match the current filters.
            </div>
          ) : (
            (() => {
              // Group flats by floor for an organized architectural layout
              const floorsInDisplay = Array.from(
                new Set(displayedFlats.map((f) => f.floorNumber ?? 0))
              ).sort((a, b) => a - b);

              return floorsInDisplay.map((floorNum) => {
                const floorFlats = displayedFlats.filter(
                  (f) => (f.floorNumber ?? 0) === floorNum
                );
                return (
                  <div key={floorNum} className="space-y-2.5">
                    {/* Floor Header Bar */}
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-600" />
                        <h4 className="text-xs font-bold text-slate-900 tracking-tight">
                          {floorNum === 0 ? "Ground Floor" : `Floor ${floorNum}`}
                        </h4>
                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded-full">
                          {floorFlats.length} {floorFlats.length === 1 ? "unit" : "units"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => selectFloorFlats(floorNum)}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 transition"
                      >
                        Select All Floor {floorNum}
                      </button>
                    </div>

                    {/* Clean Unit Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {floorFlats.map((flat) => {
                        const isSelected = selectedIds.has(flat.id);
                        const isModified = modifiedIds.has(flat.id);

                        return (
                          <div
                            key={flat.id}
                            className={`relative rounded-xl border transition-all p-3.5 flex flex-col justify-between space-y-3 ${
                              isSelected
                                ? "bg-blue-50/90 border-blue-400 shadow-sm ring-1 ring-blue-400/40"
                                : isModified
                                ? "bg-amber-50/70 border-amber-300 shadow-xs"
                                : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs"
                            }`}
                          >
                            {/* Card Top: Unit Number & Checkbox & Status */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => toggleSelectOne(flat.id)}
                                  className="text-slate-400 hover:text-slate-800 transition flex-shrink-0 cursor-pointer"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4 text-blue-600" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs text-slate-400 font-medium">Unit</span>
                                    <input
                                      type="text"
                                      disabled={!canEdit}
                                      value={flat.unitNumber || ""}
                                      onChange={(e) =>
                                        handleFieldChange(flat.id, "unitNumber", e.target.value)
                                      }
                                      placeholder="Unit"
                                      className="w-16 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Status Select Badge */}
                              <select
                                disabled={!canEdit}
                                value={flat.status}
                                onChange={(e) => handleFieldChange(flat.id, "status", e.target.value)}
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border focus:outline-none cursor-pointer flex-shrink-0 ${
                                  flat.status === "AVAILABLE"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : flat.status === "SOLD"
                                    ? "bg-purple-50 text-purple-700 border-purple-200"
                                    : flat.status === "BOOKED"
                                    ? "bg-blue-50 text-blue-700 border-blue-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}
                              >
                                <option value="AVAILABLE">Available</option>
                                <option value="SOLD">Sold</option>
                                <option value="BOOKED">Booked</option>
                                <option value="ON_HOLD">On Hold</option>
                                <option value="INACTIVE">Inactive</option>
                              </select>
                            </div>

                            {/* Card Middle: Price & Area Inputs */}
                            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                              <div>
                                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">
                                  Price (₹)
                                </label>
                                <div className="relative">
                                  <span className="text-[10px] text-slate-400 absolute left-1.5 top-1/2 -translate-y-1/2">
                                    ₹
                                  </span>
                                  <input
                                    type="number"
                                    disabled={!canEdit}
                                    value={flat.askingPrice !== null ? flat.askingPrice : ""}
                                    onChange={(e) =>
                                      handleFieldChange(
                                        flat.id,
                                        "askingPrice",
                                        e.target.value !== "" ? parseFloat(e.target.value) : null
                                      )
                                    }
                                    placeholder="Price"
                                    className="w-full bg-white border border-slate-200 rounded pl-4 pr-1.5 py-1 text-xs font-bold tabular-nums text-slate-900 focus:outline-none focus:border-blue-500"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">
                                  Area
                                </label>
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    disabled={!canEdit}
                                    value={flat.area !== null ? flat.area : ""}
                                    onChange={(e) =>
                                      handleFieldChange(
                                        flat.id,
                                        "area",
                                        e.target.value !== "" ? parseFloat(e.target.value) : null
                                      )
                                    }
                                    placeholder="Area"
                                    className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                                  />
                                  <span className="text-[10px] text-slate-400 flex-shrink-0">
                                    sqft
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Card Bottom: Floor tag & Modified flag */}
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100/80 text-[10px]">
                              <span className="text-slate-500 font-medium">
                                Floor: <strong className="text-slate-700">{flat.floorNumber ?? "-"}</strong>
                              </span>
                              {isModified ? (
                                <span className="font-bold text-amber-600 bg-amber-100/90 px-1.5 py-0.2 rounded">
                                  Modified
                                </span>
                              ) : (
                                <span className="text-slate-400">Clean</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()
          )}
        </div>
      ) : (
        /* Spreadsheet Style Table */
        <div className="overflow-x-auto max-h-[580px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0 z-10 border-b border-slate-200 shadow-sm">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    {selectedIds.size > 0 && selectedIds.size === displayedFlats.length ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-2.5 px-3 font-semibold">Flat / Unit No.</th>
                <th className="py-2.5 px-3 font-semibold text-center w-24">Floor</th>
                <th className="py-2.5 px-3 font-semibold">Area (sq ft)</th>
                <th className="py-2.5 px-3 font-semibold">Asking Price (₹)</th>
                <th className="py-2.5 px-3 font-semibold text-center w-36">Status</th>
                <th className="py-2.5 px-3 text-right font-semibold">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedFlats.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-slate-400">
                    No flats match the current filters.
                  </td>
                </tr>
              ) : (
                displayedFlats.map((flat) => {
                  const isSelected = selectedIds.has(flat.id);
                  const isModified = modifiedIds.has(flat.id);

                  return (
                    <tr
                      key={flat.id}
                      className={`transition-colors ${
                        isSelected
                          ? "bg-blue-50/70"
                          : isModified
                          ? "bg-amber-50/60"
                          : "hover:bg-slate-50/80"
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(flat.id)}
                          className="text-slate-400 hover:text-slate-800"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Unit Number */}
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={flat.unitNumber || ""}
                          onChange={(e) => handleFieldChange(flat.id, "unitNumber", e.target.value)}
                          placeholder="e.g. 101"
                          className="w-28 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </td>

                      {/* Floor Number */}
                      <td className="py-2 px-3 text-center">
                        <input
                          type="number"
                          disabled={!canEdit}
                          value={flat.floorNumber !== null ? flat.floorNumber : ""}
                          onChange={(e) =>
                            handleFieldChange(
                              flat.id,
                              "floorNumber",
                              e.target.value !== "" ? parseInt(e.target.value, 10) : null
                            )
                          }
                          className="w-16 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono text-center font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                      </td>

                      {/* Area */}
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            disabled={!canEdit}
                            value={flat.area !== null ? flat.area : ""}
                            onChange={(e) =>
                              handleFieldChange(
                                flat.id,
                                "area",
                                e.target.value !== "" ? parseFloat(e.target.value) : null
                              )
                            }
                            placeholder="850"
                            className="w-24 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                          />
                          <span className="text-[10px] text-slate-400">sq ft</span>
                        </div>
                      </td>

                      {/* Asking Price */}
                      <td className="py-2 px-3">
                        <div className="relative">
                          <span className="text-[11px] text-slate-400 absolute left-2 top-1/2 -translate-y-1/2">
                            ₹
                          </span>
                          <input
                            type="number"
                            disabled={!canEdit}
                            value={flat.askingPrice !== null ? flat.askingPrice : ""}
                            onChange={(e) =>
                              handleFieldChange(
                                flat.id,
                                "askingPrice",
                                e.target.value !== "" ? parseFloat(e.target.value) : null
                              )
                            }
                            placeholder="6500000"
                            className="w-36 bg-white border border-slate-200 rounded pl-5 pr-2 py-1 text-xs font-semibold tabular-nums text-slate-900 focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </td>

                      {/* Status Dropdown */}
                      <td className="py-2 px-3 text-center">
                        <select
                          disabled={!canEdit}
                          value={flat.status}
                          onChange={(e) => handleFieldChange(flat.id, "status", e.target.value)}
                          className={`text-[11px] font-bold px-2 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                            flat.status === "AVAILABLE"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : flat.status === "SOLD"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : flat.status === "BOOKED"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          <option value="AVAILABLE">Available</option>
                          <option value="SOLD">Sold</option>
                          <option value="BOOKED">Booked</option>
                          <option value="ON_HOLD">On Hold</option>
                          <option value="INACTIVE">Inactive</option>
                        </select>
                      </td>

                      {/* State flag */}
                      <td className="py-2 px-3 text-right">
                        {isModified ? (
                          <span className="text-[10px] font-semibold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded">
                            Modified
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-300">Clean</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer Summary */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
        <div>
          Showing {displayedFlats.length} of {flats.length} flats
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            {flats.filter((f) => f.status === "AVAILABLE").length} Available
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-purple-700">
            <span className="w-2 h-2 rounded-full bg-purple-500 inline-block" />
            {flats.filter((f) => f.status === "SOLD").length} Sold
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-blue-700">
            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
            {flats.filter((f) => f.status === "BOOKED").length} Booked
          </span>
        </div>
      </div>
    </div>
  );
}

