"use client";

import { useState } from "react";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { BulkFlatsEditor } from "@/components/BulkFlatsEditor";
import { DocumentUploader } from "@/components/DocumentUploader";
import { PropertyActionButtons } from "./PropertyActionButtons";
import {
  ArrowLeft,
  Building2,
  MapPin,
  CheckCircle2,
  FileText,
  Layout,
  Share2,
  Phone,
  Layers,
  ChevronRight,
  TrendingUp,
  Download,
  Eye,
  Plus,
  Sliders,
  DollarSign,
  PieChart as PieIcon,
  MessageCircle,
  Upload,
  Video,
  Image as ImageIcon,
  Link2,
  ExternalLink,
  Trash2,
  Play,
  X,
} from "lucide-react";

interface Flat {
  id: string;
  name: string;
  unitNumber: string | null;
  floorNumber: number | null;
  status: string;
  askingPrice: number | null;
  monthlyRent: number | null;
  area: number | null;
  areaUnit: string | null;
  deals?: any[];
}

interface PropertyViewClientProps {
  property: any;
  currentUser: any;
  isOwner: boolean;
}

export function PropertyViewClient({
  property,
  currentUser,
  isOwner,
}: PropertyViewClientProps) {
  const [activeTab, setActiveTab] = useState<
    | "inventory_chart"
    | "available_flats"
    | "overview"
    | "floor_plan"
    | "photos_videos"
    | "documents"
    | "bulk_editor"
  >("inventory_chart");

  const [selectedFlat, setSelectedFlat] = useState<Flat | null>(null);

  // Images, Videos and Google Drive links state
  const [images, setImages] = useState<string[]>(
    Array.isArray(property.images) && property.images.length > 0
      ? property.images
      : [
          "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
        ]
  );
  const [videos, setVideos] = useState<string[]>(
    Array.isArray(property.videos) ? property.videos : []
  );
  const [driveLinks, setDriveLinks] = useState<string[]>(
    Array.isArray(property.driveLinks) ? property.driveLinks : []
  );

  const [newDriveInput, setNewDriveInput] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [activeVideoModal, setActiveVideoModal] = useState<string | null>(null);

  // Sync media updates to API
  const persistMedia = async (
    nextImages: string[],
    nextVideos: string[],
    nextDriveLinks: string[]
  ) => {
    try {
      await fetch(`/api/properties/${property.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: nextImages,
          videos: nextVideos,
          driveLinks: nextDriveLinks,
        }),
      });
    } catch (err) {
      console.error("Failed to sync media updates:", err);
    }
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "image" | "video") => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingMedia(true);
    try {
      const uploadedUrls: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append("file", file);
        formData.append("title", `${property.name}_${file.name}`);
        formData.append("propertyId", property.id);

        const res = await fetch("/api/documents/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to upload file");

        const url = `/api/documents/download?key=${encodeURIComponent(data.document.storageKey)}`;
        uploadedUrls.push(url);
      }

      if (type === "image") {
        const updated = [...uploadedUrls, ...images];
        setImages(updated);
        await persistMedia(updated, videos, driveLinks);
      } else {
        const updated = [...uploadedUrls, ...videos];
        setVideos(updated);
        await persistMedia(images, updated, driveLinks);
      }
    } catch (err: any) {
      alert("Media upload error: " + err.message);
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  const handleAddDriveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDriveInput.trim()) return;

    const trimmed = newDriveInput.trim();
    const updated = [trimmed, ...driveLinks];
    setDriveLinks(updated);
    setNewDriveInput("");
    await persistMedia(images, videos, updated);
  };

  const handleRemoveImage = async (idx: number) => {
    const updated = images.filter((_, i) => i !== idx);
    setImages(updated);
    await persistMedia(updated, videos, driveLinks);
  };

  const handleRemoveVideo = async (idx: number) => {
    const updated = videos.filter((_, i) => i !== idx);
    setVideos(updated);
    await persistMedia(images, updated, driveLinks);
  };

  const handleRemoveDriveLink = async (idx: number) => {
    const updated = driveLinks.filter((_, i) => i !== idx);
    setDriveLinks(updated);
    await persistMedia(images, videos, updated);
  };

  const flats: Flat[] = (property.flats || []).map((f: any) => ({
    id: f.id,
    name: f.name,
    unitNumber: f.unitNumber,
    floorNumber: f.floorNumber,
    status: f.status,
    askingPrice: f.askingPrice ? Number(f.askingPrice) : null,
    monthlyRent: f.monthlyRent ? Number(f.monthlyRent) : null,
    area: f.area ? Number(f.area) : null,
    areaUnit: f.areaUnit || "sq ft",
    deals: f.deals || [],
  }));

  // Calculations for summary stats
  const totalFlatsCount = flats.length;
  const availableCount = flats.filter((f) => f.status === "AVAILABLE").length;
  const onHoldCount = flats.filter((f) => f.status === "ON_HOLD").length;
  const bookedCount = flats.filter((f) => f.status === "BOOKED").length;
  const soldCount = flats.filter((f) => f.status === "SOLD").length;

  const availablePct = totalFlatsCount ? Math.round((availableCount / totalFlatsCount) * 100) : 0;
  const onHoldPct = totalFlatsCount ? Math.round((onHoldCount / totalFlatsCount) * 100) : 0;
  const bookedPct = totalFlatsCount ? Math.round((bookedCount / totalFlatsCount) * 100) : 0;
  const soldPct = totalFlatsCount ? Math.round((soldCount / totalFlatsCount) * 100) : 0;

  // Distinct floors
  const floors = Array.from(
    new Set(flats.map((f) => f.floorNumber).filter((fl) => fl !== null))
  ).sort((a: any, b: any) => b - a); // Top floor down to 1st

  // Unique unit positions per floor (e.g. 01, 02, 03, 04)
  const maxUnitsPerFloor = floors.length
    ? Math.max(...floors.map((fl) => flats.filter((f) => f.floorNumber === fl).length))
    : 4;
  const columnHeaders = Array.from({ length: Math.max(maxUnitsPerFloor, 4) }, (_, i) =>
    `Flat 0${i + 1}`
  );

  // Configuration counts (e.g. 2 BHK, 3 BHK based on area or name)
  const configStats = (() => {
    let b2 = { total: 0, available: 0, minPrice: Infinity };
    let b3 = { total: 0, available: 0, minPrice: Infinity };

    flats.forEach((f) => {
      const is3Bhk = (f.area && f.area >= 1100) || f.name.toLowerCase().includes("3 bhk");
      const target = is3Bhk ? b3 : b2;
      target.total += 1;
      if (f.status === "AVAILABLE") {
        target.available += 1;
        if (f.askingPrice && f.askingPrice < target.minPrice) {
          target.minPrice = f.askingPrice;
        }
      }
    });

    return {
      b2: {
        name: "2 BHK",
        total: b2.total || Math.ceil(totalFlatsCount / 2),
        available: b2.available,
        startingPrice: b2.minPrice !== Infinity ? b2.minPrice : property.askingPrice ? Number(property.askingPrice) : 5400000,
      },
      b3: {
        name: "3 BHK",
        total: b3.total || Math.floor(totalFlatsCount / 2),
        available: b3.available,
        startingPrice: b3.minPrice !== Infinity ? b3.minPrice : property.askingPrice ? Number(property.askingPrice) * 1.35 : 7400000,
      },
    };
  })();

  const formatLakhs = (amt: number) => {
    const inLakhs = amt / 100000;
    return `₹ ${inLakhs.toFixed(2)} Lakh*`;
  };

  // Helper status color classes
  const getStatusColor = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return {
          bg: "bg-[#86EFAC]/80 hover:bg-[#4ADE80] border-[#4ADE80]",
          badge: "bg-emerald-600 text-white",
          text: "text-emerald-900",
          label: "Available",
        };
      case "ON_HOLD":
        return {
          bg: "bg-[#FDE68A]/80 hover:bg-[#FCD34D] border-[#FCD34D]",
          badge: "bg-amber-500 text-white",
          text: "text-amber-900",
          label: "Hold",
        };
      case "BOOKED":
        return {
          bg: "bg-[#93C5FD]/80 hover:bg-[#60A5FA] border-[#60A5FA]",
          badge: "bg-blue-600 text-white",
          text: "text-blue-900",
          label: "Booked",
        };
      case "SOLD":
        return {
          bg: "bg-[#FCA5A5]/80 hover:bg-[#F87171] border-[#F87171]",
          badge: "bg-rose-500 text-white",
          text: "text-rose-900",
          label: "Sold",
        };
      default:
        return {
          bg: "bg-slate-100 hover:bg-slate-200 border-slate-300",
          badge: "bg-slate-500 text-white",
          text: "text-slate-800",
          label: status,
        };
    }
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `Check out ${property.name} inventory chart: ${totalFlatsCount} total units, ${availableCount} available right now. Located at ${property.locality}, ${property.city}. Contact us for booking!`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb & Navigation Bar */}
      <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
        <div className="flex items-center gap-1.5">
          <Link
            href="/properties"
            className="flex items-center gap-1 text-slate-600 hover:text-slate-900 font-semibold transition"
          >
            <span>&lt; Properties</span>
          </Link>
          <span>&gt;</span>
          <span className="text-slate-900 font-bold">{property.name}</span>
        </div>

        <div className="flex items-center gap-2">
          <PropertyActionButtons
            property={{ id: property.id, name: property.name }}
            canDelete={isOwner}
          />
        </div>
      </div>

      {/* Top Hero Card (Exact layout as reference) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Left: Building Image with RERA Badge */}
          <div className="lg:col-span-3">
            <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-gradient-to-tr from-slate-800 via-slate-700 to-slate-600 shadow-md group">
              <img
                src={
                  images[0] ||
                  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80"
                }
                alt={property.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-2 left-2 bg-emerald-700/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                <span>RERA Approved</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("photos_videos")}
                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold gap-1.5 transition cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Manage Photos & Videos</span>
              </button>
            </div>
          </div>

          {/* Middle: Title, Location & Attributes */}
          <div className="lg:col-span-5 space-y-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {property.name}
              </h1>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                <span>
                  {property.address ? `${property.address}, ` : ""}
                  {property.locality}, {property.city} {property.state ? `- ${property.state}` : ""}
                </span>
              </p>
            </div>

            {/* Badges strip */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="px-2.5 py-0.5 rounded-md font-semibold text-blue-700 bg-blue-50 border border-blue-200/60">
                Residential
              </span>
              <span className="px-2.5 py-0.5 rounded-md font-semibold text-slate-700 bg-slate-100 border border-slate-200">
                2 BHK / 3 BHK
              </span>
              <span className="px-2.5 py-0.5 rounded-md font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Ready Possession</span>
              </span>
            </div>

            {/* Quick Metrics (3 Icons) */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-800">1 Building</div>
                  <div className="text-[10px] text-slate-400">A Wing</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-800">
                    G+{floors.length || 7}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    ({(floors.length || 7) + 1} Floors)
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-violet-50 text-violet-600">
                  <Layout className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-800">
                    {totalFlatsCount || 32}
                  </div>
                  <div className="text-[10px] text-slate-400">Total Flats</div>
                </div>
              </div>
            </div>
          </div>

          {/* Pricing Highlight Box (Cream/Yellowish card) */}
          <div className="lg:col-span-2 bg-[#FFFDF5] border border-[#FDE68A] rounded-xl p-3.5 space-y-2 text-center shadow-xs">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                2 BHK Starting From
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {formatLakhs(configStats.b2.startingPrice)}
              </div>
            </div>

            <div className="pt-2 border-t border-[#FEF3C7]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                3 BHK Starting From
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {formatLakhs(configStats.b3.startingPrice)}
              </div>
            </div>
          </div>

          {/* Right Action Widgets (Brochure & Floor Plan) */}
          <div className="lg:col-span-2 space-y-2">
            <button
              onClick={() => setActiveTab("documents")}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-2.5 transition text-left group shadow-xs"
            >
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs flex-shrink-0 group-hover:scale-105 transition-transform">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 truncate">Project Brochure</div>
                <div className="text-[10px] font-semibold text-blue-600">Download</div>
              </div>
            </button>

            <button
              onClick={() => setActiveTab("floor_plan")}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-2.5 transition text-left group shadow-xs"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs flex-shrink-0 group-hover:scale-105 transition-transform">
                <Layout className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 truncate">Floor Plan</div>
                <div className="text-[10px] font-semibold text-blue-600">View</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Tab Navigation & Share Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 bg-white p-2 rounded-xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin">
          {[
            { id: "overview", label: "Overview" },
            { id: "inventory_chart", label: "Inventory Chart" },
            { id: "available_flats", label: "Available Flats" },
            { id: "floor_plan", label: "Floor Plan" },
            { id: "photos_videos", label: "Photos & Videos" },
            { id: "documents", label: "Documents" },
            { id: "bulk_editor", label: "Bulk Editor" },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={handleShareWhatsApp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Inventory</span>
          </button>
        </div>
      </div>

      {/* TAB 1: INVENTORY CHART (Exact copy of user reference layout) */}
      {activeTab === "inventory_chart" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Column (6 Cols): Floor-wise Availability Matrix */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Floor-wise Availability &mdash; A Wing
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">
                Click any flat for specs
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-center border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <th className="py-2 px-2 text-left w-20">Floor</th>
                    {columnHeaders.slice(0, 4).map((col, idx) => (
                      <th key={idx} className="py-2 px-2 font-bold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {floors.map((floorNum) => {
                    const floorFlats = flats
                      .filter((f) => f.floorNumber === floorNum)
                      .sort((a, b) => (a.unitNumber || "").localeCompare(b.unitNumber || ""));

                    return (
                      <tr key={floorNum}>
                        <td className="py-2 px-2 text-left font-bold text-slate-700 whitespace-nowrap">
                          {floorNum === 0 ? "Ground Floor" : `${floorNum}${floorNum === 1 ? "st" : floorNum === 2 ? "nd" : floorNum === 3 ? "rd" : "th"} Floor`}
                        </td>
                        {Array.from({ length: 4 }).map((_, colIdx) => {
                          const flat = floorFlats[colIdx];
                          if (!flat) {
                            return (
                              <td key={colIdx} className="p-1">
                                <div className="h-11 rounded-lg bg-slate-50 border border-slate-200/50 flex items-center justify-center text-[10px] text-slate-300">
                                  -
                                </div>
                              </td>
                            );
                          }

                          const color = getStatusColor(flat.status);
                          const is3Bhk = (flat.area && flat.area >= 1100) || flat.name.toLowerCase().includes("3 bhk");

                          return (
                            <td key={flat.id} className="p-1">
                              <button
                                type="button"
                                onClick={() => setSelectedFlat(flat)}
                                className={`w-full min-h-[46px] rounded-lg border p-1 transition-all flex flex-col justify-between items-center cursor-pointer shadow-2xs ${color.bg}`}
                              >
                                <div className="flex items-center justify-center gap-1 w-full">
                                  <span className="font-extrabold text-[12px] text-slate-900">
                                    {flat.unitNumber || flat.name}
                                  </span>
                                  {flat.status !== "AVAILABLE" && (
                                    <span className={`text-[8px] font-bold px-1 rounded uppercase ${color.badge}`}>
                                      {color.label}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-semibold text-slate-600">
                                  {is3Bhk ? "3 BHK" : "2 BHK"}
                                </div>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

                  {/* Ground Floor Parking row like reference */}
                  <tr className="bg-slate-50/70 border-t border-slate-200">
                    <td className="py-2.5 px-2 text-left font-bold text-slate-700">
                      Ground Floor
                    </td>
                    <td className="p-1">
                      <div className="h-8 rounded-lg bg-slate-200/80 text-slate-600 text-[11px] font-semibold flex items-center justify-center">
                        Parking
                      </div>
                    </td>
                    <td className="p-1">
                      <div className="h-8 rounded-lg bg-slate-200/80 text-slate-600 text-[11px] font-semibold flex items-center justify-center">
                        Parking
                      </div>
                    </td>
                    <td className="p-1">
                      <div className="h-8 rounded-lg bg-slate-200/80 text-slate-600 text-[11px] font-semibold flex items-center justify-center">
                        Lobby
                      </div>
                    </td>
                    <td className="p-1">
                      <div className="h-8 rounded-lg bg-slate-200/80 text-slate-600 text-[11px] font-semibold flex items-center justify-center">
                        Parking
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Middle Column (3.5 Cols): Inventory Summary Donut Chart & Floor-wise Table */}
          <div className="lg:col-span-3 space-y-4">
            {/* Inventory Donut Summary Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-900">
                Inventory Summary &mdash; A Wing
              </h3>

              <div className="flex items-center gap-4">
                {/* Visual Donut representation */}
                <div className="relative w-24 h-24 rounded-full flex items-center justify-center flex-shrink-0 shadow-inner"
                  style={{
                    background: `conic-gradient(#22C55E 0% ${availablePct}%, #EAB308 ${availablePct}% ${availablePct + onHoldPct}%, #3B82F6 ${availablePct + onHoldPct}% ${availablePct + onHoldPct + bookedPct}%, #EF4444 ${availablePct + onHoldPct + bookedPct}% 100%)`
                  }}
                >
                  <div className="w-14 h-14 bg-white rounded-full flex flex-col items-center justify-center shadow-xs">
                    <span className="text-sm font-extrabold text-slate-900 leading-none">
                      {totalFlatsCount}
                    </span>
                    <span className="text-[8px] font-bold text-slate-400 uppercase">
                      Total Flats
                    </span>
                  </div>
                </div>

                {/* Legend breakdown with counts & percentages */}
                <div className="space-y-1 text-[11px] min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                      Available
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      : {availableCount} ({availablePct}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
                      Hold
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      : {onHoldCount} ({onHoldPct}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                      Booked
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      : {bookedCount} ({bookedPct}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                      Sold
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      : {soldCount} ({soldPct}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Floor-wise Availability Data Table (Exact as reference) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-2">
              <h3 className="text-xs font-bold text-slate-900">
                Floor-wise Availability
              </h3>

              <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
                <table className="w-full text-center border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                      <th className="py-1.5 px-2 text-left">Floor</th>
                      <th className="py-1.5 px-1">Total</th>
                      <th className="py-1.5 px-1 text-emerald-600">Available</th>
                      <th className="py-1.5 px-1 text-amber-600">Hold</th>
                      <th className="py-1.5 px-1 text-blue-600">Booked</th>
                      <th className="py-1.5 px-1 text-rose-600">Sold</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {floors.map((fl) => {
                      const fFlats = flats.filter((f) => f.floorNumber === fl);
                      const fTotal = fFlats.length;
                      const fAvail = fFlats.filter((f) => f.status === "AVAILABLE").length;
                      const fHold = fFlats.filter((f) => f.status === "ON_HOLD").length;
                      const fBooked = fFlats.filter((f) => f.status === "BOOKED").length;
                      const fSold = fFlats.filter((f) => f.status === "SOLD").length;

                      return (
                        <tr key={fl} className="hover:bg-slate-50">
                          <td className="py-1 px-2 text-left font-semibold text-slate-700">
                            {fl === 0 ? "Ground" : `${fl}${fl === 1 ? "st" : fl === 2 ? "nd" : fl === 3 ? "rd" : "th"} Floor`}
                          </td>
                          <td className="py-1 px-1 font-bold">{fTotal}</td>
                          <td className="py-1 px-1 font-bold text-emerald-600">{fAvail}</td>
                          <td className="py-1 px-1 font-bold text-amber-600">{fHold}</td>
                          <td className="py-1 px-1 font-bold text-blue-600">{fBooked}</td>
                          <td className="py-1 px-1 font-bold text-rose-600">{fSold}</td>
                        </tr>
                      );
                    })}
                    {/* Summary row */}
                    <tr className="bg-blue-50/70 border-t border-blue-200 font-black text-slate-900">
                      <td className="py-1.5 px-2 text-left">Total</td>
                      <td className="py-1.5 px-1">{totalFlatsCount}</td>
                      <td className="py-1.5 px-1 text-emerald-700">{availableCount}</td>
                      <td className="py-1.5 px-1 text-amber-700">{onHoldCount}</td>
                      <td className="py-1.5 px-1 text-blue-700">{bookedCount}</td>
                      <td className="py-1.5 px-1 text-rose-700">{soldCount}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column (2.5 Cols): Configuration Summary & Status Legend */}
          <div className="lg:col-span-3 space-y-4">
            {/* Configuration Summary Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900">
                Configuration Summary
              </h3>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <div className="font-bold text-slate-800">2 BHK</div>
                  <div className="text-slate-500 font-medium">{configStats.b2.total} Flats</div>
                  <span className="px-2 py-0.5 rounded-md font-bold text-[10px] text-emerald-700 bg-emerald-100/80">
                    {configStats.b2.available} Available
                  </span>
                </div>

                <div className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <div className="font-bold text-slate-800">3 BHK</div>
                  <div className="text-slate-500 font-medium">{configStats.b3.total} Flats</div>
                  <span className="px-2 py-0.5 rounded-md font-bold text-[10px] text-emerald-700 bg-emerald-100/80">
                    {configStats.b3.available} Available
                  </span>
                </div>
              </div>
            </div>

            {/* Legend (Status) Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-900">
                Legend (Status)
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-md bg-emerald-500 flex-shrink-0" />
                  <span className="font-bold text-slate-800">Available</span>
                  <span className="text-[11px] text-slate-400">&ndash; विक्रीसाठी उपलब्ध</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-md bg-amber-400 flex-shrink-0" />
                  <span className="font-bold text-slate-800">Hold</span>
                  <span className="text-[11px] text-slate-400">&ndash; तात्पुरता राखीव</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-md bg-blue-500 flex-shrink-0" />
                  <span className="font-bold text-slate-800">Booked</span>
                  <span className="text-[11px] text-slate-400">&ndash; बुकिंग झालेले</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-md bg-rose-500 flex-shrink-0" />
                  <span className="font-bold text-slate-800">Sold</span>
                  <span className="text-[11px] text-slate-400">&ndash; विक्री पूर्ण</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setActiveTab("available_flats")}
                  className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-between shadow-xs transition cursor-pointer"
                >
                  <span>View Available Flats ({availableCount})</span>
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  onClick={handleShareWhatsApp}
                  className="w-full py-2.5 px-3 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center gap-2 transition shadow-2xs cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>Share to Client</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Selected Flat Quick-Spec Drawer/Bar */}
      {selectedFlat && (
        <div className="p-4 bg-blue-50/90 border border-blue-300 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-sm">
              {selectedFlat.unitNumber || selectedFlat.name}
            </div>
            <div>
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <span>Unit {selectedFlat.unitNumber || selectedFlat.name}</span>
                <span className="text-xs text-slate-500 font-medium">
                  (Floor {selectedFlat.floorNumber})
                </span>
                <StatusBadge status={selectedFlat.status} />
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                Size: <strong>{selectedFlat.area ? `${selectedFlat.area} sq ft` : "Standard"}</strong> &bull; Price:{" "}
                <strong>{selectedFlat.askingPrice ? formatCurrency(selectedFlat.askingPrice) : "On Request"}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/leads/new?propertyId=${selectedFlat.id}`}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition"
            >
              Book / Create Lead
            </Link>
            <button
              onClick={() => setSelectedFlat(null)}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: AVAILABLE FLATS LIST */}
      {activeTab === "available_flats" && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Available Units Ready for Booking ({availableCount} Flats)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Current unreserved inventory available for client presentation
              </p>
            </div>
            <button
              onClick={() => setActiveTab("bulk_editor")}
              className="text-xs font-bold text-blue-600 hover:text-blue-800"
            >
              Open Bulk Editor &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {flats
              .filter((f) => f.status === "AVAILABLE")
              .map((flat) => (
                <div
                  key={flat.id}
                  className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 transition space-y-2 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-black text-sm text-slate-900">
                        Unit {flat.unitNumber || flat.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        Floor {flat.floorNumber} &bull; {flat.area ? `${flat.area} sq ft` : "Standard"}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                      Available
                    </span>
                  </div>

                  <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                      {flat.askingPrice ? formatCurrency(flat.askingPrice) : "Price on Request"}
                    </span>
                    <Link
                      href={`/leads/new?propertyId=${flat.id}`}
                      className="text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      Book Unit &rarr;
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 3: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
              Property Specifications & Description
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">Property Type</span>
                <span className="font-bold text-slate-900">{property.type.replace("_", " ")}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Project</span>
                <span className="font-bold text-slate-900">{property.project?.name || "Independent"}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Super Built-up Area</span>
                <span className="font-bold text-slate-900">{property.area ? `${property.area} ${property.areaUnit}` : "-"}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Registered Owner</span>
                <span className="font-bold text-slate-900">{property.owner?.name || "Agency Listing"}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Assigned Staff</span>
                <span className="font-bold text-slate-900">{property.assignedTo?.name || "Unassigned"}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Exclusive Agreement</span>
                <span className="font-bold text-slate-900">{property.exclusiveSellingActive ? "Active" : "Standard"}</span>
              </div>
            </div>

            {property.description && (
              <div className="pt-3 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">
                  Description & Project Highlights
                </span>
                <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {property.description}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
              Agency Actions & Inquiries
            </h3>
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <span>Active Transactions</span>
                <strong className="text-slate-900">{property.deals?.length || 0} Deals</strong>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <span>Total Units</span>
                <strong className="text-slate-900">{totalFlatsCount} Flats</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FLOOR PLAN */}
      {activeTab === "floor_plan" && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <h3 className="font-bold text-sm text-slate-900">
            Architectural Floor Plans & Layouts
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
              <div className="text-xs font-bold text-slate-800">Typical Floor Plan (Floors 1 to 7)</div>
              <div className="aspect-[16/9] bg-white rounded-lg border border-slate-200 flex items-center justify-center text-xs text-slate-400">
                Floor Plan Schematic (Units 01 to 04)
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
              <div className="text-xs font-bold text-slate-800">Ground Floor Parking & Lobby Plan</div>
              <div className="aspect-[16/9] bg-white rounded-lg border border-slate-200 flex items-center justify-center text-xs text-slate-400">
                Ground Floor Parking & Security Layout
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PHOTOS & VIDEOS (With Real Upload, Video Player & Google Drive Links) */}
      {activeTab === "photos_videos" && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900 tracking-tight">
                Property Gallery, Walkthrough Videos & Drive Links
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload real site photos, property walkthrough video clips, or paste Google Drive folders
              </p>
            </div>

            {/* Quick Upload Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition shadow-xs cursor-pointer">
                <ImageIcon className="w-4 h-4" />
                <span>Upload Photos</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => handleMediaUpload(e, "image")}
                  className="hidden"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition shadow-xs cursor-pointer">
                <Video className="w-4 h-4" />
                <span>Upload Videos</span>
                <input
                  type="file"
                  multiple
                  accept="video/*"
                  onChange={(e) => handleMediaUpload(e, "video")}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {uploadingMedia && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700 font-semibold flex items-center gap-2 animate-pulse">
              <Upload className="w-4 h-4 animate-bounce" />
              <span>Uploading media file to agency storage, please wait...</span>
            </div>
          )}

          {/* Section A: Google Drive & Cloud Links */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Link2 className="w-4 h-4 text-blue-600" />
                <span>Google Drive / Cloud Folder Links ({driveLinks.length})</span>
              </div>
            </div>

            <form onSubmit={handleAddDriveLink} className="flex gap-2">
              <input
                type="url"
                required
                value={newDriveInput}
                onChange={(e) => setNewDriveInput(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/... or Dropbox link"
                className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Link</span>
              </button>
            </form>

            {driveLinks.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {driveLinks.map((link, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-3 text-xs"
                  >
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-blue-600 hover:text-blue-800 hover:underline truncate flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">{link}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemoveDriveLink(idx)}
                      className="text-slate-400 hover:text-rose-600 p-1 transition"
                      title="Remove link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section B: Property Walkthrough Videos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Video className="w-4 h-4 text-indigo-600" />
                <span>Site Walkthrough Videos ({videos.length})</span>
              </h4>
            </div>

            {videos.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No video files uploaded yet. Click &ldquo;Upload Videos&rdquo; above to attach site drone footage, flat interior tours, or sample videos.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {videos.map((vidUrl, idx) => (
                  <div
                    key={idx}
                    className="group relative rounded-xl overflow-hidden border border-slate-200 aspect-video bg-black flex items-center justify-center shadow-xs"
                  >
                    <video src={vidUrl} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setActiveVideoModal(vidUrl)}
                      className="absolute inset-0 bg-black/40 flex items-center justify-center text-white transition hover:bg-black/20 cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-full bg-white/90 text-blue-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 ml-0.5" />
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveVideo(idx)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 text-white hover:bg-rose-600 transition"
                      title="Delete video"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section C: Property Images & Photo Gallery */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-blue-600" />
                <span>Photos & Elevation Gallery ({images.length})</span>
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {images.map((imgUrl, idx) => (
                <div
                  key={idx}
                  className="group relative rounded-xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100 shadow-xs"
                >
                  <img src={imgUrl} alt={`Property image ${idx + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition">
                    <a
                      href={imgUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg bg-white/90 text-slate-800 hover:bg-white transition"
                      title="View full"
                    >
                      <Eye className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="p-1.5 rounded-lg bg-white/90 text-rose-600 hover:bg-rose-50 transition"
                      title="Delete image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Video Lightbox Modal */}
      {activeVideoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveVideoModal(null);
          }}
        >
          <div className="relative w-full max-w-3xl bg-black rounded-2xl overflow-hidden shadow-2xl">
            <button
              onClick={() => setActiveVideoModal(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-rose-600 transition"
            >
              <X className="w-5 h-5" />
            </button>
            <video src={activeVideoModal} controls autoPlay className="w-full aspect-video" />
          </div>
        </div>
      )}

      {/* TAB 6: DOCUMENTS */}
      {activeTab === "documents" && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Property Documents & Clearances ({property.documents?.length || 0})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Download verified project brochure, sanction letters and title extracts
              </p>
            </div>
          </div>

          <DocumentUploader propertyId={property.id} />
        </div>
      )}

      {/* TAB 7: BULK EDITOR */}
      {activeTab === "bulk_editor" && (
        <BulkFlatsEditor
          buildingId={property.id}
          buildingName={property.name}
          initialFlats={flats}
          canEdit={true}
        />
      )}
    </div>
  );
}

