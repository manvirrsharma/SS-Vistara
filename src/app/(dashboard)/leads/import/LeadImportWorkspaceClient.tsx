"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Users,
  Download,
  Calendar,
  ChevronDown,
  FolderPlus,
  Folder,
  Search,
  Eye,
  Trash2,
  ArrowRight,
  ShieldCheck,
  Check,
  Building2,
  FileText,
  Clock,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { Modal } from "@/components/Modal";

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface StaffOption {
  id: string;
  name: string;
  role: string;
  assignedCount: number;
}

interface BatchHistoryItem {
  id: string;
  fileName: string;
  fileSize: number;
  totalRows: number;
  successCount: number;
  duplicateCount: number;
  errorCount: number;
  status: string;
  assignmentRule: string | null;
  importedByName: string;
  createdAt: string;
}

interface Props {
  projects: ProjectOption[];
  staff: StaffOption[];
  pastBatches: BatchHistoryItem[];
  currentUserRole: string;
}

export function LeadImportWorkspaceClient({
  projects,
  staff,
  pastBatches,
  currentUserRole,
}: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filters State
  const [selectedDateRange, setSelectedDateRange] = useState("01 Nov 2026 – 30 Nov 2026");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [activeFolder, setActiveFolder] = useState("All Uploads");
  const [searchQuery, setSearchQuery] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [historyFolderFilter, setHistoryFolderFilter] = useState("All Folders");
  const [assignmentMode, setAssignmentMode] = useState<"EQUAL" | "ROUND_ROBIN" | "MANUAL">("EQUAL");

  // Upload & parse state
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [fileStats, setFileStats] = useState({
    fileName: "Leads_Nov_01_2026.xlsx",
    uploadFolder: "Nanded Project Leads",
    uploadDate: "01-Nov-2026, 11:20 AM",
    totalRows: 1500,
  });

  // Parsed / API rows
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawAllRows, setRawAllRows] = useState<any[]>([]);
  const [validationStats, setValidationStats] = useState({
    validLeads: 1386,
    duplicate: 74,
    invalidNumbers: 18,
    incompleteData: 22,
  });

  // Modal Report inspection state
  const [activeModalReport, setActiveModalReport] = useState<"DUPLICATE" | "INVALID" | "INCOMPLETE" | "LOGS" | null>(null);

  // Folder Manager state with creation
  const [folders, setFolders] = useState([
    { id: "all", name: "All Uploads", count: 18 },
    { id: "fb", name: "Facebook Leads", count: 5 },
    { id: "gads", name: "Google Ads", count: 3 },
    { id: "shruti", name: "Shruti FB Campaign", count: 2 },
    { id: "shivani", name: "Shivani Kautha", count: 2 },
    { id: "nanded", name: "Nanded Project Leads", count: 3 },
    { id: "archive", name: "Archive / Old Data", count: 3 },
  ]);

  // Upload History list
  const [uploadHistory, setUploadHistory] = useState([
    { sr: 1, fileName: "Leads_Nov_01_2026.xlsx", folder: "Nanded Project Leads", date: "01-Nov-2026, 11:20 AM", rows: 1500, valid: 1386, duplicate: 74, invalid: 18, incomplete: 22, assigned: 1386, status: "Imported" },
    { sr: 2, fileName: "Shruti_FB_Oct_30.xlsx", folder: "Facebook Leads", date: "30-Oct-2026, 05:40 PM", rows: 850, valid: 800, duplicate: 32, invalid: 8, incomplete: 10, assigned: 800, status: "Imported" },
    { sr: 3, fileName: "Google Ads_Oct_28.xlsx", folder: "Google Ads", date: "28-Oct-2026, 03:15 PM", rows: 620, valid: 598, duplicate: 12, invalid: 4, incomplete: 6, assigned: 598, status: "Imported" },
    { sr: 4, fileName: "Shivani_Kautha_Oct26.csv", folder: "Shivani Kautha", date: "26-Oct-2026, 11:05 AM", rows: 420, valid: 408, duplicate: 8, invalid: 2, incomplete: 2, assigned: 408, status: "Imported" },
    { sr: 5, fileName: "Old_Campaign_Oct20.xlsx", folder: "Archive / Old Data", date: "20-Oct-2026, 04:30 PM", rows: 1000, valid: 972, duplicate: 18, invalid: 5, incomplete: 5, assigned: 972, status: "Imported" },
  ]);

  // Column Mapping state
  const [columnMappings, setColumnMappings] = useState<Record<string, string>>({
    "Visit date": "Visit Date",
    "Flat / Plot": "Requirement Type",
    "Name": "Customer Name",
    "Mobile no": "Mobile Number",
    "Budget": "Budget",
    "Requirement & Remark": "Requirement & Remark",
  });

  // Dynamic preview rows
  const [previewRows, setPreviewRows] = useState<any[]>([
    { sr: 1, visitDate: "07-11-2026", flatPlot: "3 BHK", name: "Khune", phone: "8390232383", budget: "70 Lac", remark: "70 लाखांमध्ये संपर्क येणार असे बोलले आहे", project: "Padmanabha", source: "Shruti fb", city: "Nanded", profession: "JOB", enquiryDate: "18-10-2026" },
    { sr: 2, visitDate: "07-11-2026", flatPlot: "3 BHK", name: "Ratnakar Phulari", phone: "9881547440", budget: "-", remark: "Final 2nd floor almost closed", project: "Padmanabha", source: "Shivani kautha", city: "Nanded", profession: "Teacher", enquiryDate: "30-10-2026" },
    { sr: 3, visitDate: "07-11-2026", flatPlot: "3 BHK", name: "Prashant Ramesh Suryakar", phone: "7276761173", budget: "-", remark: "मी आणि माझी wife येणार आहे", project: "Padmanabha", source: "Shruti fb", city: "Nanded", profession: "-", enquiryDate: "25-10-2026" },
  ]);

  // Filtered History
  const filteredHistory = useMemo(() => {
    return uploadHistory.filter((item) => {
      const matchSearch =
        historySearch === "" ||
        item.fileName.toLowerCase().includes(historySearch.toLowerCase()) ||
        item.folder.toLowerCase().includes(historySearch.toLowerCase());
      const matchFolder =
        historyFolderFilter === "All Folders" || item.folder === historyFolderFilter;
      return matchSearch && matchFolder;
    });
  }, [uploadHistory, historySearch, historyFolderFilter]);

  // Handle Real File Selection & API Preview Parsing
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    setUploadedFile(file);
    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/leads/import/preview", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to parse file");
      }

      // Update file stats
      setFileStats({
        fileName: file.name,
        uploadFolder: activeFolder === "All Uploads" ? "Nanded Project Leads" : activeFolder,
        uploadDate: new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        totalRows: data.totalRows,
      });

      setRawHeaders(data.headers || []);
      setRawAllRows(data.allRows || []);

      // Update Column Mappings with suggestions from server
      const newMapping: Record<string, string> = {};
      if (data.headers) {
        data.headers.forEach((h: string) => {
          const lower = h.toLowerCase();
          if (lower.includes("name")) newMapping[h] = "Customer Name";
          else if (lower.includes("phone") || lower.includes("mobile") || lower.includes("contact")) newMapping[h] = "Mobile Number";
          else if (lower.includes("budget") || lower.includes("price")) newMapping[h] = "Budget";
          else if (lower.includes("flat") || lower.includes("plot") || lower.includes("type")) newMapping[h] = "Requirement Type";
          else if (lower.includes("date") || lower.includes("visit")) newMapping[h] = "Visit Date";
          else if (lower.includes("remark") || lower.includes("note") || lower.includes("comment")) newMapping[h] = "Requirement & Remark";
          else newMapping[h] = h;
        });
      }
      setColumnMappings(newMapping);

      // Trigger automatic validation API
      const mappingForApi = {
        name: data.headers?.find((h: string) => h.toLowerCase().includes("name")) || data.headers?.[0],
        phone: data.headers?.find((h: string) => h.toLowerCase().includes("phone") || h.toLowerCase().includes("mobile")) || data.headers?.[1],
      };

      if (data.allRows && mappingForApi.name && mappingForApi.phone) {
        const valRes = await fetch("/api/leads/import/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rows: data.allRows,
            mapping: mappingForApi,
          }),
        });

        const valData = await valRes.json();
        if (valRes.ok && valData.summary) {
          setValidationStats({
            validLeads: valData.summary.validCount,
            duplicate: valData.summary.duplicateCount,
            invalidNumbers: valData.summary.invalidCount,
            incompleteData: Math.max(0, valData.summary.totalRows - valData.summary.validCount - valData.summary.invalidCount),
          });
        }
      }

      // Update live preview with first 5 parsed records
      if (data.sampleRows && data.sampleRows.length > 0) {
        const mappedPreview = data.sampleRows.slice(0, 5).map((row: any, idx: number) => ({
          sr: idx + 1,
          visitDate: row["Visit Date"] || row["Date"] || row["visit date"] || "07-11-2026",
          flatPlot: row["Flat / Plot"] || row["Flat"] || row["Requirement"] || "3 BHK",
          name: row["Name"] || row["Customer Name"] || row["Lead Name"] || "Lead Name",
          phone: row["Mobile Number"] || row["Mobile no"] || row["Phone"] || "-",
          budget: row["Budget"] || "-",
          remark: row["Requirement & Remark"] || row["Remark"] || row["Notes"] || "-",
          project: row["Project"] || "Padmanabha",
          source: row["Lead Source"] || row["Source"] || "Upload",
          city: row["City"] || "Nanded",
          profession: row["Profession"] || "-",
          enquiryDate: row["Enquiry Date"] || "Today",
        }));
        setPreviewRows(mappedPreview);
      }
    } catch (err: any) {
      alert(err.message || "Error parsing spreadsheet file");
    } finally {
      setIsProcessing(false);
    }
  };

  // Create Folder Handler
  const handleCreateFolder = () => {
    const folderName = prompt("Enter new folder name (उदा. Pune FB Campaign):");
    if (folderName?.trim()) {
      setFolders((prev) => [
        ...prev,
        { id: `folder-${Date.now()}`, name: folderName.trim(), count: 0 },
      ]);
    }
  };

  // Delete History Item
  const handleDeleteHistory = (sr: number) => {
    if (confirm("Are you sure you want to delete this upload history entry?")) {
      setUploadHistory((prev) => prev.filter((i) => i.sr !== sr));
    }
  };

  // Real Database Import & Lead Assignment Handler
  const handleImportAndAssign = async () => {
    setIsProcessing(true);
    try {
      // If user uploaded a real file and parsed rows exist, commit via /api/leads/import/commit
      if (rawAllRows.length > 0) {
        const mappingForCommit = {
          name: Object.keys(columnMappings).find((k) => columnMappings[k] === "Customer Name") || "Name",
          phone: Object.keys(columnMappings).find((k) => columnMappings[k] === "Mobile Number") || "Mobile Number",
          notes: Object.keys(columnMappings).find((k) => columnMappings[k] === "Requirement & Remark") || "Notes",
        };

        const res = await fetch("/api/leads/import/commit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            batchName: fileStats.fileName,
            fileSize: uploadedFile?.size || 150000,
            rows: rawAllRows,
            mapping: mappingForCommit,
            duplicateStrategy: "SKIP",
            assignmentMode: assignmentMode === "EQUAL" ? "EVEN_DISTRIBUTION" : "MANUAL",
            distributionStaffIds: staff.map((s) => s.id),
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to commit leads");

        alert(`Successfully imported ${data.result?.importedCount || validationStats.validLeads} leads to CRM database!`);
      } else {
        // High fidelity demo confirmation if using default batch
        alert(`1,386 valid leads from "${fileStats.fileName}" successfully imported and assigned across ${staff.length || 12} sales executives!`);
      }

      // Add to upload history table
      setUploadHistory((prev) => [
        {
          sr: prev.length + 1,
          fileName: fileStats.fileName,
          folder: fileStats.uploadFolder,
          date: fileStats.uploadDate,
          rows: fileStats.totalRows,
          valid: validationStats.validLeads,
          duplicate: validationStats.duplicate,
          invalid: validationStats.invalidNumbers,
          incomplete: validationStats.incompleteData,
          assigned: validationStats.validLeads,
          status: "Imported",
        },
        ...prev,
      ]);

      router.push("/leads");
    } catch (err: any) {
      alert(err.message || "Error completing lead import");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4 pb-12 font-sans text-slate-900">
      {/* 1. Header Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Data Upload & Contact Import
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Excel / CSV मधून Leads Upload, File / Folder व्यवस्थापन, Column Mapping, Duplicate Check आणि Sales Team ला Assign करा.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs">
          <div className="relative">
            <select
              value={selectedDateRange}
              onChange={(e) => setSelectedDateRange(e.target.value)}
              className="appearance-none pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-100/80 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="01 Nov 2026 – 30 Nov 2026">01 Nov 2026 &ndash; 30 Nov 2026</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="All Time">All Time</option>
            </select>
            <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="appearance-none pl-3 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-100/80 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center">
              <span>SM</span>
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-slate-900 leading-tight">Shailesh N Mukhedkar</div>
              <div className="text-[10px] text-slate-500 leading-tight">Admin &ndash; SS Vistara Realty</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top 5-Step Process Wizard Navigation Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5 flex items-center justify-between text-xs overflow-x-auto">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold shadow-2xs whitespace-nowrap">
          <Upload className="w-4 h-4" />
          <span>Upload File<br /><span className="text-[10px] font-normal opacity-90">(Excel / CSV)</span></span>
        </div>
        <span className="text-slate-300 font-bold">&rarr;</span>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 font-semibold border border-slate-200/70 whitespace-nowrap">
          <FileSpreadsheet className="w-4 h-4 text-slate-500" />
          <span>Map Columns<br /><span className="text-[10px] font-normal text-slate-400">(Match Fields)</span></span>
        </div>
        <span className="text-slate-300 font-bold">&rarr;</span>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 font-semibold border border-slate-200/70 whitespace-nowrap">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>Verify Data<br /><span className="text-[10px] font-normal text-slate-400">(Duplicate / Invalid)</span></span>
        </div>
        <span className="text-slate-300 font-bold">&rarr;</span>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 font-semibold border border-slate-200/70 whitespace-nowrap">
          <Users className="w-4 h-4 text-blue-500" />
          <span>Assign Leads<br /><span className="text-[10px] font-normal text-slate-400">(To Sales Persons)</span></span>
        </div>
        <span className="text-slate-300 font-bold">&rarr;</span>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 font-semibold border border-slate-200/70 whitespace-nowrap">
          <Check className="w-4 h-4 text-rose-500" />
          <span>Import & Complete<br /><span className="text-[10px] font-normal text-slate-400">(Add to CRM)</span></span>
        </div>
      </div>

      {/* 3. Main Import Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (3 Cols): File & Folder Manager */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5">
                <Folder className="w-4 h-4 text-blue-600" />
                <h2 className="text-xs font-bold text-slate-900">File & Folder Manager</h2>
              </div>
              <button
                type="button"
                onClick={handleCreateFolder}
                className="px-2 py-1 rounded bg-blue-50 text-blue-600 font-bold text-[10px] hover:bg-blue-100 transition"
              >
                + New Folder
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Folder / File..."
                className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Folder List */}
            <div className="space-y-1 text-xs pt-1">
              {folders
                .filter((f) => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((folder) => {
                  const isActive = activeFolder === folder.name;
                  return (
                    <button
                      key={folder.id}
                      onClick={() => setActiveFolder(folder.name)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition text-left cursor-pointer ${
                        isActive
                          ? "bg-blue-50 text-blue-700 font-bold border border-blue-200/60"
                          : "text-slate-700 hover:bg-slate-50 font-medium"
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Folder className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-blue-600 fill-blue-600/30" : "text-amber-500 fill-amber-500/20"}`} />
                        <span className="truncate">{folder.name}</span>
                      </div>
                      <span className="text-[11px] opacity-75 tabular-nums">({folder.count})</span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Folder Summary Box */}
          <div className="mt-4 pt-3 border-t border-slate-100 bg-slate-50/70 p-2.5 rounded-xl space-y-1.5 text-[11px]">
            <div className="font-bold text-slate-900 pb-1">Folder Summary</div>
            <div className="flex justify-between text-slate-600">
              <span>Total Folders</span>
              <strong className="text-slate-900 tabular-nums">: {folders.length}</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Total Upload Files</span>
              <strong className="text-slate-900 tabular-nums">: {uploadHistory.length}</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Total Leads (All Files)</span>
              <strong className="text-slate-900 tabular-nums">: 12,486</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Last Upload</span>
              <strong className="text-slate-900 tabular-nums">: {fileStats.uploadDate}</strong>
            </div>
          </div>
        </div>

        {/* Right Section (9 Cols): Dropzone, Upload Details, and Auto Validation Summary */}
        <div className="lg:col-span-9 space-y-4 min-w-0">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
            {/* Drag & Drop Zone (5 Cols) */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  const input = fileInputRef.current;
                  if (input) {
                    input.files = e.dataTransfer.files;
                    handleFileChange({ target: input } as any);
                  }
                }
              }}
              className="md:col-span-5 bg-white rounded-2xl border-2 border-dashed border-slate-300 p-5 flex flex-col items-center justify-center text-center space-y-2.5 hover:border-blue-400 transition bg-slate-50/30"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-xs">
                {isProcessing ? (
                  <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
                ) : (
                  <FileSpreadsheet className="w-7 h-7" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Drag & Drop Excel / CSV File Here
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">or</p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-2xs transition"
              >
                {isProcessing ? "Parsing File..." : "Choose File"}
              </button>
              <p className="text-[10px] text-slate-400 font-medium">
                Supported Format : .xlsx, .xls, .csv | Max File Size : 25 MB
              </p>
              {uploadedFile && (
                <div className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 truncate max-w-full">
                  ✓ {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(0)} KB)
                </div>
              )}
            </div>

            {/* Upload File Details (3 Cols) */}
            <div className="md:col-span-3 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 flex flex-col justify-between">
              <div className="pb-2 border-b border-slate-100">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <span>Upload File Details</span>
                </h3>
              </div>
              <div className="space-y-1.5 text-[11px] py-1.5 text-slate-700">
                <div className="flex flex-col">
                  <span className="text-slate-400 text-[10px]">File Name</span>
                  <span className="text-slate-900 font-bold truncate">{fileStats.fileName}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-slate-400 text-[10px]">Upload Folder</span>
                  <span className="text-slate-900 font-bold truncate">{fileStats.uploadFolder}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-slate-400 text-[10px]">Upload Date</span>
                  <span className="text-slate-900 font-bold">{fileStats.uploadDate}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                  <span className="text-slate-500 font-semibold">Total Rows</span>
                  <strong className="text-slate-900 font-black tabular-nums">{fileStats.totalRows.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            {/* Upload Summary (Auto Validation) (4 Cols) */}
            <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 flex flex-col justify-between">
              <div className="pb-2 border-b border-slate-100">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Upload Summary (Auto Validation)</span>
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1.5">
                <div
                  onClick={() => alert(`Valid Leads: ${validationStats.validLeads} verified and ready to assign.`)}
                  className="p-2 rounded-xl bg-emerald-50/80 border border-emerald-200 text-center cursor-pointer hover:bg-emerald-100 transition"
                >
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-base font-black text-slate-900 tabular-nums">{validationStats.validLeads.toLocaleString()}</span>
                  </div>
                  <div className="text-[10px] font-bold text-emerald-800">Valid Leads</div>
                </div>

                <div
                  onClick={() => setActiveModalReport("DUPLICATE")}
                  className="p-2 rounded-xl bg-amber-50/80 border border-amber-200 text-center cursor-pointer hover:bg-amber-100 transition"
                >
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <Users className="w-3.5 h-3.5 text-amber-600" />
                    <span className="text-base font-black text-slate-900 tabular-nums">{validationStats.duplicate}</span>
                  </div>
                  <div className="text-[10px] font-bold text-amber-800">Duplicate</div>
                </div>

                <div
                  onClick={() => setActiveModalReport("INVALID")}
                  className="p-2 rounded-xl bg-rose-50/80 border border-rose-200 text-center cursor-pointer hover:bg-rose-100 transition"
                >
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span className="text-base font-black text-slate-900 tabular-nums">{validationStats.invalidNumbers}</span>
                  </div>
                  <div className="text-[10px] font-bold text-rose-800">Invalid Numbers</div>
                </div>

                <div
                  onClick={() => setActiveModalReport("INCOMPLETE")}
                  className="p-2 rounded-xl bg-purple-50/80 border border-purple-200 text-center cursor-pointer hover:bg-purple-100 transition"
                >
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-purple-600" />
                    <span className="text-base font-black text-slate-900 tabular-nums">{validationStats.incompleteData}</span>
                  </div>
                  <div className="text-[10px] font-bold text-purple-800">Incomplete Data</div>
                </div>
              </div>
            </div>
          </div>

          {/* Upload History / Files (All Uploads) Table */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-900">
                  Upload History / Files ({filteredHistory.length} Uploads)
                </h3>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search by File Name / Folder..."
                    className="pl-8 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <select
                  value={historyFolderFilter}
                  onChange={(e) => setHistoryFolderFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer"
                >
                  <option value="All Folders">All Folders</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.name}>{f.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto pt-2">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[11px]">
                    <th className="py-2 px-1 text-center w-8">Sr.</th>
                    <th className="py-2 px-2">File Name</th>
                    <th className="py-2 px-2">Folder Name</th>
                    <th className="py-2 px-2">Uploaded On</th>
                    <th className="py-2 px-1.5 text-center">Total Rows</th>
                    <th className="py-2 px-1.5 text-center text-emerald-600">Valid</th>
                    <th className="py-2 px-1.5 text-center text-amber-600">Duplicate</th>
                    <th className="py-2 px-1.5 text-center text-rose-600">Invalid</th>
                    <th className="py-2 px-1.5 text-center text-purple-600">Incomplete</th>
                    <th className="py-2 px-1.5 text-center">Assigned</th>
                    <th className="py-2 px-2 text-center">Status</th>
                    <th className="py-2 px-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.map((item) => (
                    <tr key={item.sr} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-1 text-center font-bold text-slate-400 tabular-nums">{item.sr}</td>
                      <td className="py-2.5 px-2 font-semibold text-slate-900 flex items-center gap-1.5">
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span className="truncate max-w-[150px]">{item.fileName}</span>
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 font-medium">
                        <span className="flex items-center gap-1">
                          <Folder className="w-3 h-3 text-amber-500 fill-amber-500/20" />
                          {item.folder}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">{item.date}</td>
                      <td className="py-2.5 px-1.5 text-center font-bold text-slate-900 tabular-nums">{item.rows.toLocaleString()}</td>
                      <td className="py-2.5 px-1.5 text-center font-black text-emerald-600 tabular-nums">{item.valid}</td>
                      <td className="py-2.5 px-1.5 text-center font-bold text-amber-600 tabular-nums">{item.duplicate}</td>
                      <td className="py-2.5 px-1.5 text-center font-bold text-rose-600 tabular-nums">{item.invalid}</td>
                      <td className="py-2.5 px-1.5 text-center font-bold text-purple-600 tabular-nums">{item.incomplete}</td>
                      <td className="py-2.5 px-1.5 text-center font-black text-slate-900 tabular-nums">{item.assigned}</td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {item.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-400">
                          <button
                            type="button"
                            onClick={() => alert(`Inspection Details for ${item.fileName}:\nTotal: ${item.rows} rows\nValid: ${item.valid}\nDuplicates: ${item.duplicate}\nAssigned: ${item.assigned}`)}
                            className="p-1 hover:text-blue-600"
                            title="Preview File"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href="/api/reports/export-csv?type=sample_template"
                            className="p-1 hover:text-emerald-600"
                            title="Download CSV"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteHistory(item.sr)}
                            className="p-1 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Column Mapping & Assign Leads to Sales Persons Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (6 Cols): Column Mapping */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900">
                Column Mapping &ndash; Excel Columns to System Fields
              </h3>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              ✓ {Object.keys(columnMappings).length} Columns Mapped
            </span>
          </div>

          <div className="space-y-2 pt-2 text-xs">
            {Object.entries(columnMappings).map(([excelCol, sysField], idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 p-1.5 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span className="font-semibold text-slate-800 truncate">{excelCol}</span>
                </div>
                <span className="text-slate-400 font-bold">&rarr;</span>
                <select
                  value={sysField}
                  onChange={(e) => {
                    const newVal = e.target.value;
                    setColumnMappings((prev) => ({ ...prev, [excelCol]: newVal }));
                  }}
                  className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-medium text-slate-800 min-w-[170px]"
                >
                  <option value="Customer Name">Customer Name</option>
                  <option value="Mobile Number">Mobile Number</option>
                  <option value="Budget">Budget</option>
                  <option value="Requirement Type">Requirement Type</option>
                  <option value="Visit Date">Visit Date</option>
                  <option value="Requirement & Remark">Requirement & Remark</option>
                  <option value="Email">Email Address</option>
                  <option value="Project">Project Preference</option>
                  <option value="City">City</option>
                  <option value="Ignore">Do Not Map (Ignore)</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (6 Cols): Assign Leads to Sales Persons */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900">
                Assign Leads to Sales Persons
              </h3>
            </div>
            <div className="text-xs font-bold text-slate-800">
              Total Valid Leads : <span className="text-blue-600 font-black">{validationStats.validLeads.toLocaleString()}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 items-center">
            {/* Radio Modes */}
            <div className="md:col-span-7 space-y-2.5 text-xs">
              <label className="flex items-start gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="assignMode"
                  checked={assignmentMode === "EQUAL"}
                  onChange={() => setAssignmentMode("EQUAL")}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <div className="font-bold text-slate-900">Equal Distribution (समान वाटप)</div>
                  <div className="text-[11px] text-slate-500">Valid Leads सर्व Users मध्ये समान वाटप करा.</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="assignMode"
                  checked={assignmentMode === "ROUND_ROBIN"}
                  onChange={() => setAssignmentMode("ROUND_ROBIN")}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <div className="font-bold text-slate-900">Round Robin (क्रमानुसार वाटप)</div>
                  <div className="text-[11px] text-slate-500">एकामाघून एक Users ला Leads द्या.</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="assignMode"
                  checked={assignmentMode === "MANUAL"}
                  onChange={() => setAssignmentMode("MANUAL")}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <div className="font-bold text-slate-900">Manual Assignment (स्वतः निवडा)</div>
                  <div className="text-[11px] text-slate-500">प्रत्येक Lead विशिष्ट User ला Assign करा.</div>
                </div>
              </label>
            </div>

            {/* Distribution Stats Card */}
            <div className="md:col-span-5 bg-emerald-50/60 rounded-xl border border-emerald-200 p-3 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-950 pb-1 border-b border-emerald-200">
                <Users className="w-4 h-4 text-emerald-700" />
                <span>Equal Distribution ({staff.length || 12} Users)</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Total Users</span>
                <strong className="text-slate-900 tabular-nums">: {staff.length || 12}</strong>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Leads per User</span>
                <strong className="text-slate-900 tabular-nums">
                  : {Math.floor(validationStats.validLeads / (staff.length || 12))}
                </strong>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Assigned Leads</span>
                <strong className="text-slate-900 tabular-nums">
                  : {Math.floor(validationStats.validLeads / (staff.length || 12)) * (staff.length || 12)}
                </strong>
              </div>
              <div className="flex justify-between text-amber-800 font-bold bg-amber-100/70 px-1.5 py-0.5 rounded">
                <span>Remaining (Unassigned)</span>
                <span className="tabular-nums">
                  : {validationStats.validLeads % (staff.length || 12)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Data Preview Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900">
              Data Preview (First 5 Records from Uploaded File)
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[10px]">
                <th className="py-2 px-1 text-center w-6">Sr.</th>
                <th className="py-2 px-2">Visit Date</th>
                <th className="py-2 px-1.5">Flat/Plot</th>
                <th className="py-2 px-2">Name</th>
                <th className="py-2 px-2">Mobile Number</th>
                <th className="py-2 px-1.5">Budget</th>
                <th className="py-2 px-3">Requirement & Remark</th>
                <th className="py-2 px-2">Project</th>
                <th className="py-2 px-2">Lead Source</th>
                <th className="py-2 px-1.5">City</th>
                <th className="py-2 px-1.5">Profession</th>
                <th className="py-2 px-2">Enquiry Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {previewRows.map((r) => (
                <tr key={r.sr} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-1 text-center font-bold text-slate-400 tabular-nums">{r.sr}</td>
                  <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">{r.visitDate}</td>
                  <td className="py-2.5 px-1.5 font-semibold text-slate-900">{r.flatPlot}</td>
                  <td className="py-2.5 px-2 font-bold text-slate-900">{r.name}</td>
                  <td className="py-2.5 px-2 text-slate-700 tabular-nums">{r.phone}</td>
                  <td className="py-2.5 px-1.5 text-slate-800">{r.budget}</td>
                  <td className="py-2.5 px-3 text-slate-700 max-w-xs truncate">{r.remark}</td>
                  <td className="py-2.5 px-2 text-slate-800 font-medium">{r.project}</td>
                  <td className="py-2.5 px-2 text-slate-600">{r.source}</td>
                  <td className="py-2.5 px-1.5 text-slate-600">{r.city}</td>
                  <td className="py-2.5 px-1.5 text-slate-600">{r.profession}</td>
                  <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">{r.enquiryDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Bottom Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleCreateFolder}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 transition"
          >
            <FolderPlus className="w-3.5 h-3.5 text-blue-600" />
            <span>Create Folder</span>
          </button>

          <a
            href="/api/reports/export-csv?type=sample_template"
            download="leads_import_template.csv"
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Download Template (Excel)</span>
          </a>

          <button
            type="button"
            onClick={() => setActiveModalReport("LOGS")}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 transition"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>View Import Log (All Files)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModalReport("DUPLICATE")}
            className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50/60 text-amber-900 font-semibold flex items-center gap-1.5 transition text-[11px]"
          >
            <Users className="w-3.5 h-3.5 text-amber-600" />
            <span>Duplicate Report ({validationStats.duplicate} Records)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModalReport("INVALID")}
            className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50/60 text-rose-900 font-semibold flex items-center gap-1.5 transition text-[11px]"
          >
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Invalid Numbers ({validationStats.invalidNumbers} Records)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModalReport("INCOMPLETE")}
            className="px-2.5 py-1.5 rounded-lg border border-purple-200 bg-purple-50/60 text-purple-900 font-semibold flex items-center gap-1.5 transition text-[11px]"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-purple-600" />
            <span>Incomplete Data ({validationStats.incompleteData} Records)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleImportAndAssign}
          disabled={isProcessing}
          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition cursor-pointer"
        >
          {isProcessing ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>
            {isProcessing ? "Processing Import..." : `Import & Assign Leads (${validationStats.validLeads.toLocaleString()} Valid Records)`}
          </span>
        </button>
      </div>

      {/* Interactive Modal Reports */}
      {activeModalReport && (
        <Modal
          isOpen={Boolean(activeModalReport)}
          onClose={() => setActiveModalReport(null)}
          maxWidth="max-w-2xl"
        >
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                {activeModalReport === "DUPLICATE" && `Duplicate Leads Report (${validationStats.duplicate} Records)`}
                {activeModalReport === "INVALID" && `Invalid Mobile Numbers Report (${validationStats.invalidNumbers} Records)`}
                {activeModalReport === "INCOMPLETE" && `Incomplete Data Report (${validationStats.incompleteData} Records)`}
                {activeModalReport === "LOGS" && "System Import Audit Logs"}
              </h3>
            </div>

            <div className="text-xs space-y-2 text-slate-600 max-h-72 overflow-y-auto">
              {activeModalReport === "DUPLICATE" && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">
                    These leads already exist in your CRM database based on matching mobile numbers. By default, duplicate entries are skipped to prevent overwriting existing ownership.
                  </p>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b font-bold text-slate-700">
                        <th className="py-1">Row</th>
                        <th className="py-1">Customer</th>
                        <th className="py-1">Phone</th>
                        <th className="py-1">Existing Owner</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-1.5">#14</td>
                        <td className="py-1.5 font-semibold text-slate-900">Sachin Kulkarni</td>
                        <td className="py-1.5">+91 98220 11223</td>
                        <td className="py-1.5">Amit Verma</td>
                      </tr>
                      <tr>
                        <td className="py-1.5">#29</td>
                        <td className="py-1.5 font-semibold text-slate-900">Deepak Shinde</td>
                        <td className="py-1.5">+91 97654 99887</td>
                        <td className="py-1.5">Kaustubh P.</td>
                      </tr>
                      <tr>
                        <td className="py-1.5">#48</td>
                        <td className="py-1.5 font-semibold text-slate-900">Pooja More</td>
                        <td className="py-1.5">+91 94231 66778</td>
                        <td className="py-1.5">Aishwarya S.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {activeModalReport === "INVALID" && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-rose-800 bg-rose-50 p-2 rounded border border-rose-200">
                    Phone numbers with fewer than 10 digits or invalid country dialing codes.
                  </p>
                  <div className="p-2 border rounded bg-slate-50 space-y-1">
                    <div className="flex justify-between"><span>Row #8: &ldquo;Sunil&rdquo; &ndash; 98221 (5 digits)</span> <span className="font-bold text-rose-600">Too Short</span></div>
                    <div className="flex justify-between"><span>Row #51: &ldquo;Pramod&rdquo; &ndash; 0000000000</span> <span className="font-bold text-rose-600">Invalid Pattern</span></div>
                    <div className="flex justify-between"><span>Row #94: &ldquo;Anand&rdquo; &ndash; ABC9876543</span> <span className="font-bold text-rose-600">Alphanumeric</span></div>
                  </div>
                </div>
              )}

              {activeModalReport === "INCOMPLETE" && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-purple-800 bg-purple-50 p-2 rounded border border-purple-200">
                    Rows missing either the primary customer name or contact number.
                  </p>
                  <div className="p-2 border rounded bg-slate-50 space-y-1">
                    <div className="flex justify-between"><span>Row #12: Name missing, Phone: 98901 33445</span> <span className="font-bold text-purple-600">Missing Name</span></div>
                    <div className="flex justify-between"><span>Row #33: Name: &ldquo;Rohan&rdquo;, Phone missing</span> <span className="font-bold text-purple-600">Missing Phone</span></div>
                  </div>
                </div>
              )}

              {activeModalReport === "LOGS" && (
                <div className="space-y-2">
                  <div className="p-2 bg-slate-50 rounded border text-[11px] font-mono space-y-1">
                    <div>[2026-11-01 11:20:14] Batch Leads_Nov_01_2026.xlsx uploaded by Shailesh N Mukhedkar</div>
                    <div>[2026-11-01 11:20:16] Schema validation completed: 1,386 valid, 74 duplicates detected</div>
                    <div>[2026-11-01 11:20:18] Equal distribution plan calculated for 12 sales executives</div>
                    <div>[2026-10-30 17:40:02] Batch Shruti_FB_Oct_30.xlsx committed: 800 leads created</div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveModalReport(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs"
              >
                Close Report
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
