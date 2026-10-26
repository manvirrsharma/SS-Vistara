"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Search, Check, ExternalLink, Navigation } from "lucide-react";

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
  const [facebookUrl, setFacebookUrl] = useState(initialData?.facebookUrl || "");
  const [instagramUrl, setInstagramUrl] = useState(initialData?.instagramUrl || "");
  const [googleReviewsUrl, setGoogleReviewsUrl] = useState(initialData?.googleReviewsUrl || "");

  // OpenStreetMap Nominatim Live Autocomplete & Map Coordinates
  const [osmQuery, setOsmQuery] = useState("");
  const [osmResults, setOsmResults] = useState<any[]>([]);
  const [osmLoading, setOsmLoading] = useState(false);
  const [osmActiveCoords, setOsmActiveCoords] = useState<{ lat: string; lon: string } | null>(null);
  const [showOsmResults, setShowOsmResults] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const searchOpenStreetMap = async (queryText: string) => {
    if (!queryText.trim() || queryText.length < 3) {
      setOsmResults([]);
      return;
    }
    setOsmLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(
          queryText
        )}&countrycodes=in&limit=6`
      );
      if (res.ok) {
        const data = await res.json();
        setOsmResults(Array.isArray(data) ? data : []);
        setShowOsmResults(true);
      }
    } catch (err) {
      console.error("OSM lookup failed", err);
    } finally {
      setOsmLoading(false);
    }
  };

  const handleOsmInputChange = (val: string) => {
    setOsmQuery(val);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      searchOpenStreetMap(val);
    }, 400);
  };

  const handleSelectLocationPlace = (place: any) => {
    const addr = place.address || {};
    const lat = place.lat;
    const lon = place.lon;

    const detectedLocality =
      addr.suburb ||
      addr.neighbourhood ||
      addr.residential ||
      addr.city_district ||
      addr.quarter ||
      addr.village ||
      addr.road ||
      locality;

    const detectedCity =
      addr.city ||
      addr.town ||
      addr.municipality ||
      addr.state_district ||
      city;

    const detectedState = addr.state || state;
    const detectedPincode = addr.postcode || pincode;

    if (detectedLocality) setLocality(detectedLocality);
    if (detectedCity) setCity(detectedCity);
    if (detectedState) setState(detectedState);
    if (detectedPincode) setPincode(detectedPincode);

    // If site address is empty, provide the street/landmark name
    if (!address || address.length < 5) {
      setAddress(place.name || place.display_name.split(",")[0]);
    }

    // Set interactive coordinates and generate Google Map link for convenience
    setOsmActiveCoords({ lat, lon });
    setMapLocation(`https://www.google.com/maps?q=${lat},${lon}`);

    setOsmQuery(place.display_name);
    setShowOsmResults(false);
  };
  // City & Locality Autocomplete & Auto-detection
  const [citySuggestions, setCitySuggestions] = useState<string[]>([]);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [localitySuggestions, setLocalitySuggestions] = useState<string[]>([]);
  const [showLocalitySuggestions, setShowLocalitySuggestions] = useState(false);
  const [localityLoading, setLocalityLoading] = useState(false);
  const localityDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Curated database of major Indian real estate cities with default state & prime postal codes
  const MAJOR_CITIES_REGISTRY: Record<string, { state: string; defaultPincode: string; popularLocalities: string[] }> = {
    "Pune": {
      state: "Maharashtra",
      defaultPincode: "411001",
      popularLocalities: ["Baner", "Hinjawadi", "Wakad", "Kharadi", "Viman Nagar", "Kothrud", "Aundh", "Hadapsar", "Bavdhan", "Magarpatta", "Ravet", "Punawale", "Moshi", "Wagholi"],
    },
    "Mumbai": {
      state: "Maharashtra",
      defaultPincode: "400001",
      popularLocalities: ["Bandra West", "Andheri West", "Andheri East", "Worli", "Juhu", "Powai", "Goregaon East", "Malad West", "Kandivali East", "Borivali West", "BKC", "Lower Parel", "Dadar"],
    },
    "Thane": {
      state: "Maharashtra",
      defaultPincode: "400601",
      popularLocalities: ["Ghodbunder Road", "Majiwada", "Kolshet Road", "Vartak Nagar", "Naupada", "Hiranandani Estate", "Panch Pakhadi"],
    },
    "Navi Mumbai": {
      state: "Maharashtra",
      defaultPincode: "400703",
      popularLocalities: ["Vashi", "Nerul", "Kharghar", "Panvel", "Ulwe", "Seawoods", "Belapur", "Airoli"],
    },
    "Nagpur": {
      state: "Maharashtra",
      defaultPincode: "440001",
      popularLocalities: ["Dharampeth", "Civil Lines", "Manish Nagar", "Wardha Road", "Besha", "Shankar Nagar"],
    },
    "Nashik": {
      state: "Maharashtra",
      defaultPincode: "422001",
      popularLocalities: ["Gangapur Road", "College Road", "Indira Nagar", "Govind Nagar", "Pathardi Phata"],
    },
    "Bengaluru": {
      state: "Karnataka",
      defaultPincode: "560001",
      popularLocalities: ["Whitefield", "Indiranagar", "Koramangala", "HSR Layout", "Electronic City", "Sarjapur Road", "Hebbal", "Yelahanka", "Marathahalli", "Bellandur"],
    },
    "Hyderabad": {
      state: "Telangana",
      defaultPincode: "500001",
      popularLocalities: ["Gachibowli", "HITEC City", "Madhapur", "Jubilee Hills", "Banjara Hills", "Kondapur", "Kukatpally", "Financial District", "Tellapur"],
    },
    "Delhi": {
      state: "Delhi",
      defaultPincode: "110001",
      popularLocalities: ["Dwarka", "Vasant Kunj", "Saket", "Greater Kailash", "Hauz Khas", "Rohini", "Connaught Place", "Janakpuri"],
    },
    "Gurugram": {
      state: "Haryana",
      defaultPincode: "122001",
      popularLocalities: ["Golf Course Road", "Cyber City", "Sohna Road", "DLF Phase 1-5", "Sector 57", "Sector 65", "Dwarka Expressway"],
    },
    "Noida": {
      state: "Uttar Pradesh",
      defaultPincode: "201301",
      popularLocalities: ["Sector 150", "Sector 62", "Sector 137", "Sector 75", "Sector 18", "Noida Expressway", "Greater Noida West"],
    },
    "Chennai": {
      state: "Tamil Nadu",
      defaultPincode: "600001",
      popularLocalities: ["OMR", "Anna Nagar", "Adyar", "T Nagar", "Velachery", "Besant Nagar", "Porur", "ECR"],
    },
    "Kolkata": {
      state: "West Bengal",
      defaultPincode: "700001",
      popularLocalities: ["New Town", "Salt Lake", "Rajarhat", "Ballygunge", "Alipore", "EM Bypass", "Behala"],
    },
    "Ahmedabad": {
      state: "Gujarat",
      defaultPincode: "380001",
      popularLocalities: ["SG Highway", "Bopal", "Prahlad Nagar", "Bodakdev", "Thaltej", "Gota", "Shela"],
    },
  };

  const handleCityChange = (val: string) => {
    setCity(val);
    const matches = Object.keys(MAJOR_CITIES_REGISTRY).filter((c) =>
      c.toLowerCase().includes(val.toLowerCase())
    );
    setCitySuggestions(matches);
    setShowCitySuggestions(true);

    // Auto-detect and pick State & default Pincode if exact match
    const foundCity = Object.keys(MAJOR_CITIES_REGISTRY).find(
      (c) => c.toLowerCase() === val.trim().toLowerCase()
    );
    if (foundCity) {
      const data = MAJOR_CITIES_REGISTRY[foundCity];
      setState(data.state);
      if (!pincode || pincode === "") {
        setPincode(data.defaultPincode);
      }
    }
  };

  const handleSelectCity = (chosenCity: string) => {
    setCity(chosenCity);
    setShowCitySuggestions(false);
    const data = MAJOR_CITIES_REGISTRY[chosenCity];
    if (data) {
      setState(data.state);
      if (!pincode || pincode === "") {
        setPincode(data.defaultPincode);
      }
    }
  };

  const handleLocalityChange = (val: string) => {
    setLocality(val);

    // 1. First check predefined popular localities for current selected city
    const currentCityData = MAJOR_CITIES_REGISTRY[city] || MAJOR_CITIES_REGISTRY["Pune"];
    const localMatches = currentCityData
      ? currentCityData.popularLocalities.filter((loc) =>
          loc.toLowerCase().includes(val.toLowerCase())
        )
      : [];

    setLocalitySuggestions(localMatches);
    setShowLocalitySuggestions(true);

    // 2. Fetch live OpenStreetMap localities in current city with debounce
    if (val.trim().length >= 3) {
      if (localityDebounceRef.current) clearTimeout(localityDebounceRef.current);
      localityDebounceRef.current = setTimeout(async () => {
        try {
          setLocalityLoading(true);
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(
              `${val}, ${city || "Pune"}`
            )}&countrycodes=in&limit=5`
          );
          if (res.ok) {
            const data = await res.json();
            const fetchedNames: string[] = [];
            data.forEach((p: any) => {
              const a = p.address || {};
              const loc = a.suburb || a.neighbourhood || a.residential || a.quarter || p.name;
              if (loc && !fetchedNames.includes(loc)) fetchedNames.push(loc);
            });
            const merged = Array.from(new Set([...localMatches, ...fetchedNames]));
            setLocalitySuggestions(merged);
          }
        } catch (e) {
          console.error(e);
        } finally {
          setLocalityLoading(false);
        }
      }, 400);
    }
  };

  const handleSelectLocality = async (chosenLocality: string) => {
    setLocality(chosenLocality);
    setShowLocalitySuggestions(false);

    // Look up pinpointed Postal Code and coordinates for this specific locality & city
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(
          `${chosenLocality}, ${city || "Pune"}`
        )}&countrycodes=in&limit=1`
      );
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          const item = data[0];
          const a = item.address || {};
          if (a.postcode) setPincode(a.postcode);
          if (a.state) setState(a.state);
          if (item.lat && item.lon) {
            setOsmActiveCoords({ lat: item.lat, lon: item.lon });
            setMapLocation(`https://www.google.com/maps?q=${item.lat},${item.lon}`);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };
  const [propertyType, setPropertyType] = useState(initialData?.propertyType || "BUILDING");
  const [selectedConfigurations, setSelectedConfigurations] = useState<string[]>(
    initialData?.configurations && initialData.configurations.length > 0
      ? initialData.configurations
      : ["1 BHK", "2 BHK", "3 BHK"]
  );
  const [customConfigInput, setCustomConfigInput] = useState("");
  const [priceMin, setPriceMin] = useState(initialData?.priceMin || "");
  const [priceMax, setPriceMax] = useState(initialData?.priceMax || "");
  const [possessionStatus, setPossessionStatus] = useState(initialData?.possessionStatus || "Under Construction");
  const [reraNumber, setReraNumber] = useState(initialData?.reraNumber || "");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    initialData?.amenities && initialData.amenities.length > 0
      ? initialData.amenities
      : ["Gymnasium", "Clubhouse", "Swimming Pool", "24/7 Security", "Children Play Area"]
  );
  const [customAmenityInput, setCustomAmenityInput] = useState("");
  const [brochureUrl, setBrochureUrl] = useState(initialData?.brochureUrl || "");
  const [projectContact, setProjectContact] = useState(initialData?.projectContact || "");
  const [contactPhone, setContactPhone] = useState(initialData?.contactPhone || "");
  const [status, setStatus] = useState(initialData?.status || "ACTIVE");
  const [assignedToId, setAssignedToId] = useState(initialData?.assignedToId || currentUserId);
  const [notes, setNotes] = useState(initialData?.notes || "");

  const handleAddConfiguration = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!selectedConfigurations.includes(trimmed)) {
      setSelectedConfigurations([...selectedConfigurations, trimmed]);
    }
  };

  const handleRemoveConfiguration = (cfg: string) => {
    setSelectedConfigurations(selectedConfigurations.filter((c) => c !== cfg));
  };

  const handleAddAmenity = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!selectedAmenities.includes(trimmed)) {
      setSelectedAmenities([...selectedAmenities, trimmed]);
    }
  };

  const handleRemoveAmenity = (amenity: string) => {
    setSelectedAmenities(selectedAmenities.filter((a) => a !== amenity));
  };

  const handleApplyAmenityBundle = (bundle: "luxury" | "essential" | "sports" | "green") => {
    const bundles: Record<string, string[]> = {
      essential: ["24/7 Security", "CCTV Surveillance", "Power Backup", "Intercom", "Elevators", "Fire Fighting System"],
      luxury: ["Infinity Swimming Pool", "Grand Clubhouse", "Gymnasium", "Spa & Sauna", "Sky Lounge / Deck", "Concierge Service", "Mini Theatre / Private Cinema"],
      sports: ["Badminton Court", "Squash Court", "Tennis Court", "Jogging / Walking Track", "Cricket Net", "Indoor Games Room"],
      green: ["Landscaped Gardens", "Rainwater Harvesting", "Solar Lighting", "EV Charging Stations", "Sewage Treatment Plant (STP)"],
    };
    const toAdd = bundles[bundle] || [];
    const merged = Array.from(new Set([...selectedAmenities, ...toAdd]));
    setSelectedAmenities(merged);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const configurations = selectedConfigurations.length > 0 ? selectedConfigurations : ["1 BHK", "2 BHK", "3 BHK"];
      const amenities = selectedAmenities;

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
        facebookUrl,
        instagramUrl,
        googleReviewsUrl,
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-2 border-b border-[#E7E5DE] gap-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
            2. Location & Address Details
          </h2>
          <span className="text-[11px] text-[#405B48] flex items-center gap-1 font-medium">
            <MapPin className="w-3.5 h-3.5" />
            Powered by OpenStreetMap (Free & Open-Source)
          </span>
        </div>

        {/* Smart OpenStreetMap Landmark / City Finder */}
        <div className="p-3 bg-gradient-to-b from-[#FAF9F5] to-[#F5F3ED] rounded-lg border border-[#E7E5DE] depth-card space-y-2 relative">
          <div className="flex items-center justify-between">
            <label className="block text-[11px] font-semibold text-[#111210]">
              Smart Location & Landmark Auto-Fill (Search Any Area, City, Colony, or Landmark)
            </label>
            {osmLoading && (
              <span className="text-[10px] text-[#405B48] flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Looking up OpenStreetMap...
              </span>
            )}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#63655D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={osmQuery}
              onChange={(e) => handleOsmInputChange(e.target.value)}
              onFocus={() => {
                if (osmResults.length > 0) setShowOsmResults(true);
              }}
              placeholder="e.g. Amanora Park Town, Hadapsar, Pune OR Cyber City, Gurugram..."
              className="w-full bg-white border border-[#E7E5DE] rounded-md pl-8 pr-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] shadow-[inset_0_1px_2px_rgba(17,18,16,0.04)]"
            />

            {/* Live Autocomplete Results Dropdown */}
            {showOsmResults && osmResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#E7E5DE] rounded-lg shadow-xl z-30 max-h-60 overflow-y-auto divide-y divide-[#E7E5DE]">
                {osmResults.map((place, idx) => (
                  <button
                    key={`${place.place_id || idx}`}
                    type="button"
                    onClick={() => handleSelectLocationPlace(place)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#EDF2EC] transition-colors flex items-start gap-2.5 group"
                  >
                    <Navigation className="w-3.5 h-3.5 text-[#405B48] flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#111210] group-hover:text-[#2C4233] truncate">
                        {place.display_name.split(",")[0]}
                      </div>
                      <div className="text-[10px] text-[#63655D] line-clamp-1">
                        {place.display_name}
                      </div>
                    </div>
                    <span className="text-[10px] text-[#405B48] bg-white px-1.5 py-0.5 rounded border border-[#D0DEC4] flex-shrink-0 font-medium">
                      Pick Location
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="text-[10px] text-[#63655D]">
            Selecting any match will automatically populate <strong>Locality, City, State, Pincode</strong>, and compute exact GPS coordinates.
          </p>

          {/* Embedded OpenStreetMap Preview if coordinates are active */}
          {osmActiveCoords && (
            <div className="mt-2 pt-2 border-t border-[#E7E5DE] rounded overflow-hidden">
              <div className="flex items-center justify-between text-[11px] mb-1.5 font-medium text-[#2C4233]">
                <span className="flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[#405B48]" /> Location Pin Active: {osmActiveCoords.lat.slice(0, 7)}, {osmActiveCoords.lon.slice(0, 7)}
                </span>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${osmActiveCoords.lat}&mlon=${osmActiveCoords.lon}#map=16/${osmActiveCoords.lat}/${osmActiveCoords.lon}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#405B48] hover:underline"
                >
                  <span>Open in OpenStreetMap</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="h-44 w-full rounded border border-[#E7E5DE] overflow-hidden">
                <iframe
                  title="OpenStreetMap Location Viewer"
                  width="100%"
                  height="100%"
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${parseFloat(osmActiveCoords.lon) - 0.008}%2C${parseFloat(osmActiveCoords.lat) - 0.005}%2C${parseFloat(osmActiveCoords.lon) + 0.008}%2C${parseFloat(osmActiveCoords.lat) + 0.005}&layer=mapnik&marker=${osmActiveCoords.lat}%2C${osmActiveCoords.lon}`}
                  className="border-0"
                />
              </div>
            </div>
          )}
        </div>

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
          {/* Locality with smart suggestions */}
          <div className="relative">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-medium text-[#4B4D46]">
                Locality *
              </label>
              {localityLoading && (
                <span className="text-[9px] text-[#405B48] flex items-center gap-0.5">
                  <Loader2 className="w-2.5 h-2.5 animate-spin" /> Locating...
                </span>
              )}
            </div>
            <input
              type="text"
              required
              value={locality}
              onChange={(e) => handleLocalityChange(e.target.value)}
              onFocus={() => {
                if (localitySuggestions.length > 0) setShowLocalitySuggestions(true);
              }}
              placeholder="e.g. Baner, Kharadi..."
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
            {/* Locality suggestions popup */}
            {showLocalitySuggestions && localitySuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#E7E5DE] rounded-md shadow-lg z-30 max-h-48 overflow-y-auto divide-y divide-[#E7E5DE]">
                <div className="px-2.5 py-1 text-[9px] uppercase font-semibold text-[#63655D] bg-[#FAF9F5]">
                  Suggested in {city || "City"}
                </div>
                {localitySuggestions.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => handleSelectLocality(loc)}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#EDF2EC] text-xs text-[#111210] transition-colors flex items-center justify-between group"
                  >
                    <span>{loc}</span>
                    <span className="text-[10px] text-[#405B48] opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* City with smart suggestions */}
          <div className="relative">
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              City *
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              onFocus={() => {
                if (citySuggestions.length > 0) setShowCitySuggestions(true);
              }}
              placeholder="e.g. Pune, Mumbai..."
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
            {/* City suggestions popup */}
            {showCitySuggestions && citySuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#E7E5DE] rounded-md shadow-lg z-30 max-h-48 overflow-y-auto divide-y divide-[#E7E5DE]">
                <div className="px-2.5 py-1 text-[9px] uppercase font-semibold text-[#63655D] bg-[#FAF9F5]">
                  Select City (Auto-fills State & Pincode)
                </div>
                {citySuggestions.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleSelectCity(c)}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#EDF2EC] text-xs text-[#111210] transition-colors flex items-center justify-between group"
                  >
                    <span>{c}</span>
                    <span className="text-[10px] text-[#4B4D46] font-medium">{MAJOR_CITIES_REGISTRY[c]?.state}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* State - Auto-picked */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-medium text-[#4B4D46]">
                State
              </label>
              <span className="text-[9px] text-[#405B48] bg-[#EDF2EC] px-1 py-0.2 rounded font-medium">Auto-picked</span>
            </div>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Maharashtra"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          {/* Postal Code - Auto-picked */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-medium text-[#4B4D46]">
                Postal Code
              </label>
              <span className="text-[9px] text-[#405B48] bg-[#EDF2EC] px-1 py-0.2 rounded font-medium">Auto-picked</span>
            </div>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Facebook Link / Page URL
            </label>
            <input
              type="url"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/project-or-builder"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Instagram Link / Profile URL
            </label>
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/project-or-builder"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
            Google Reviews Link / Rating URL
          </label>
          <input
            type="url"
            value={googleReviewsUrl}
            onChange={(e) => setGoogleReviewsUrl(e.target.value)}
            placeholder="https://g.page/r/.../review or https://search.google.com/local/reviews?placeid=..."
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
              Select Configurations
            </label>
            <div className="space-y-2">
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    handleAddConfiguration(e.target.value);
                  }
                }}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
              >
                <option value="">-- Add Configuration from list --</option>
                <optgroup label="Standard Residential">
                  <option value="1 RK">1 RK (Room Kitchen)</option>
                  <option value="1 BHK">1 BHK</option>
                  <option value="1.5 BHK">1.5 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="2.5 BHK">2.5 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="3.5 BHK">3.5 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="5 BHK">5 BHK</option>
                </optgroup>
                <optgroup label="Luxury & Specialized">
                  <option value="Studio Apartment">Studio Apartment</option>
                  <option value="Duplex Apartment">Duplex Apartment</option>
                  <option value="Penthouse">Penthouse</option>
                  <option value="Row House">Row House</option>
                  <option value="Independent Villa">Independent Villa</option>
                </optgroup>
                <optgroup label="Plotted & Commercial">
                  <option value="Residential Plot">Residential Plot</option>
                  <option value="Commercial Shop">Commercial Shop</option>
                  <option value="Office Space">Office Space</option>
                  <option value="Bare Shell Office">Bare Shell Office</option>
                </optgroup>
              </select>

              {/* Selected configuration chips */}
              <div className="flex flex-wrap items-center gap-1.5 min-h-[26px]">
                {selectedConfigurations.map((cfg) => (
                  <span
                    key={cfg}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#EDF2EC] text-[#2C4233] border border-[#D0DEC4] depth-badge"
                  >
                    <span>{cfg}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveConfiguration(cfg)}
                      className="hover:text-[#A5423B] transition cursor-pointer text-xs leading-none"
                      title="Remove configuration"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>

              {/* Custom Configuration add field */}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={customConfigInput}
                  onChange={(e) => setCustomConfigInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (customConfigInput.trim()) {
                        handleAddConfiguration(customConfigInput.trim());
                        setCustomConfigInput("");
                      }
                    }
                  }}
                  placeholder="Or type custom (e.g. 4.5 BHK Sky Villa) & press Enter"
                  className="flex-1 bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-[11px] text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customConfigInput.trim()) {
                      handleAddConfiguration(customConfigInput.trim());
                      setCustomConfigInput("");
                    }
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium text-[#2C4233] bg-[#EDF2EC] border border-[#D0DEC4] rounded hover:bg-[#E2EAE0] transition cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
              Possession Status
            </label>
            <select
              value={possessionStatus}
              onChange={(e) => setPossessionStatus(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="Ready to Move">Ready to Move (Immediate Possession)</option>
              <option value="Under Construction">Under Construction</option>
              <option value="Near Possession (Within 6 Months)">Near Possession (Within 6 Months)</option>
              <option value="Possession in 2026">Possession in 2026</option>
              <option value="Possession in 2027">Possession in 2027</option>
              <option value="Possession in 2028+">Possession in 2028+</option>
              <option value="Pre-Launch / Booking Phase">Pre-Launch / Booking Phase</option>
              <option value="Delivered / Completed">Delivered / Completed</option>
              {possessionStatus &&
                ![
                  "Ready to Move",
                  "Under Construction",
                  "Near Possession (Within 6 Months)",
                  "Possession in 2026",
                  "Possession in 2027",
                  "Possession in 2028+",
                  "Pre-Launch / Booking Phase",
                  "Delivered / Completed",
                ].includes(possessionStatus) && (
                  <option value={possessionStatus}>{possessionStatus}</option>
                )}
            </select>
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
              MahaRERA Registration Number <span className="text-[#63655D] font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={reraNumber}
              onChange={(e) => setReraNumber(e.target.value)}
              placeholder="e.g. P52100012345 (Optional / Awaited)"
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] font-mono focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
            <label className="block text-[11px] font-medium text-[#4B4D46]">
              Project Amenities & Lifestyle Features
            </label>
            {/* Smart 1-click preset bundle buttons */}
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="text-[#63655D]">Smart 1-Click Bundles:</span>
              <button
                type="button"
                onClick={() => handleApplyAmenityBundle("essential")}
                className="px-2 py-0.5 rounded border border-[#E7E5DE] bg-white hover:bg-[#FAF9F5] text-[#111210] font-medium transition cursor-pointer"
              >
                + Essentials
              </button>
              <button
                type="button"
                onClick={() => handleApplyAmenityBundle("luxury")}
                className="px-2 py-0.5 rounded border border-[#E8D9BD] bg-[#F9F4EB] hover:bg-[#F2ECE0] text-[#986C2D] font-medium transition cursor-pointer"
              >
                + Luxury / Club
              </button>
              <button
                type="button"
                onClick={() => handleApplyAmenityBundle("sports")}
                className="px-2 py-0.5 rounded border border-[#D0DEC4] bg-[#EDF2EC] hover:bg-[#E2EAE0] text-[#2C4233] font-medium transition cursor-pointer"
              >
                + Sports
              </button>
              <button
                type="button"
                onClick={() => handleApplyAmenityBundle("green")}
                className="px-2 py-0.5 rounded border border-[#C8D9E8] bg-[#EDF3F8] hover:bg-[#E0EBF3] text-[#465F7A] font-medium transition cursor-pointer"
              >
                + Eco & Green
              </button>
            </div>
          </div>

          {/* Smart Categorized Dropdown */}
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) {
                handleAddAmenity(e.target.value);
              }
            }}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] focus:outline-none focus:border-[#405B48]"
          >
            <option value="">-- Add Amenity from Categorized Catalog --</option>
            <optgroup label="Wellness & Recreation">
              <option value="Clubhouse">Grand Clubhouse</option>
              <option value="Swimming Pool">Swimming Pool</option>
              <option value="Infinity Swimming Pool">Infinity Swimming Pool</option>
              <option value="Gymnasium">Fully Equipped Gymnasium / Fitness Center</option>
              <option value="Yoga & Meditation Lawn">Yoga & Meditation Lawn</option>
              <option value="Spa & Sauna">Spa & Steam / Sauna</option>
              <option value="Sky Lounge / Deck">Sky Lounge / Rooftop Deck</option>
              <option value="Mini Theatre / Private Cinema">Mini Theatre / Private Cinema</option>
              <option value="Banquet Hall / Party Lawn">Banquet Hall / Party Lawn</option>
            </optgroup>
            <optgroup label="Sports & Outdoor">
              <option value="Badminton Court">Badminton Court (Indoor/Outdoor)</option>
              <option value="Tennis Court">Lawn Tennis Court</option>
              <option value="Squash Court">Squash Court</option>
              <option value="Basketball / Multipurpose Court">Basketball / Multipurpose Court</option>
              <option value="Cricket Net Pitch">Cricket Practice Net</option>
              <option value="Jogging / Walking Track">Jogging / Walking Track</option>
              <option value="Skating Rink">Skating Rink</option>
              <option value="Indoor Games Room">Indoor Games Room (Billiards, Table Tennis, Chess)</option>
            </optgroup>
            <optgroup label="Family & Children">
              <option value="Children Play Area">Children&apos;s Play Area & Sandpit</option>
              <option value="Kids Pool">Kids Splash Pool</option>
              <option value="Day Care / Crèche">Day Care / Crèche Facility</option>
              <option value="Senior Citizens Sit-out Area">Senior Citizens Sit-out Gazebo</option>
              <option value="Pet Park">Dedicated Pet Park / Zone</option>
            </optgroup>
            <optgroup label="Security & Infrastructure">
              <option value="24/7 Security">24/7 Gated Security Guard</option>
              <option value="CCTV Surveillance">High-Definition CCTV Surveillance</option>
              <option value="Intercom Facility">Video Door Phone & Intercom</option>
              <option value="Biometric / RFID Access">Biometric / RFID Access Control</option>
              <option value="Power Backup">100% DG Power Backup for Common Areas</option>
              <option value="High-Speed Elevators">High-Speed Automatic Elevators (Stretcher Compatible)</option>
              <option value="Fire Fighting System">Advanced Fire Detection & Hydrant System</option>
            </optgroup>
            <optgroup label="Convenience, Work & Sustainability">
              <option value="Co-working Space / Business Lounge">Co-working Space / Business Center</option>
              <option value="EV Charging Stations">EV Charging Infrastructure</option>
              <option value="Rainwater Harvesting">Rainwater Harvesting System</option>
              <option value="Solar Powered Lighting">Solar Powered Common Lighting</option>
              <option value="Sewage Treatment Plant (STP)">Sewage Treatment Plant (STP)</option>
              <option value="Piped Gas (PNG)">Piped Natural Gas (PNG)</option>
              <option value="Covered Car Parking">Covered Multi-level Car Parking</option>
            </optgroup>
          </select>

          {/* Selected Amenity Badges */}
          <div className="flex flex-wrap items-center gap-1.5 p-2 bg-white rounded border border-[#E7E5DE] min-h-[38px] depth-card">
            {selectedAmenities.length === 0 ? (
              <span className="text-[11px] text-[#63655D] italic">
                No amenities selected yet. Choose from dropdown or pick a smart 1-click bundle above.
              </span>
            ) : (
              selectedAmenities.map((amenity) => (
                <span
                  key={amenity}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#FAF9F5] text-[#111210] border border-[#E7E5DE] depth-badge"
                >
                  <span>{amenity}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAmenity(amenity)}
                    className="text-[#63655D] hover:text-[#A5423B] transition cursor-pointer text-xs leading-none"
                    title={`Remove ${amenity}`}
                  >
                    &times;
                  </button>
                </span>
              ))
            )}
          </div>

          {/* Custom Amenity input field */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={customAmenityInput}
              onChange={(e) => setCustomAmenityInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (customAmenityInput.trim()) {
                    handleAddAmenity(customAmenityInput.trim());
                    setCustomAmenityInput("");
                  }
                }
              }}
              placeholder="Or add custom specialty amenity (e.g. Helipad, Temperature-Controlled Pool, Bowling Alley)..."
              className="flex-1 bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1 text-[11px] text-[#111210] focus:outline-none focus:border-[#405B48] focus:bg-white"
            />
            <button
              type="button"
              onClick={() => {
                if (customAmenityInput.trim()) {
                  handleAddAmenity(customAmenityInput.trim());
                  setCustomAmenityInput("");
                }
              }}
              className="px-2.5 py-1 text-[11px] font-medium text-[#2C4233] bg-[#EDF2EC] border border-[#D0DEC4] rounded hover:bg-[#E2EAE0] transition cursor-pointer"
            >
              + Add
            </button>
          </div>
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
