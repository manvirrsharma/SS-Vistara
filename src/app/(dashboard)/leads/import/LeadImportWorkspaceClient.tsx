"use client";

import { useState, useRef, useMemo } from "react";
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
} from "lucide-react";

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
  const [assignmentMode, setAssignmentMode] = useState<"EQUAL" | "ROUND_ROBIN" | "MANUAL">("EQUAL");

  // Upload file state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);

  // Folder Manager list matching reference
  const [folders, setFolders] = useState([
    { id: "all", name: "All Uploads", count: 18 },
    { id: "fb", name: "Facebook Leads", count: 5 },
    { id: "gads", name: "Google Ads", count: 3 },
    { id: "shruti", name: "Shruti FB Campaign", count: 2 },
    { id: "shivani", name: "Shivani Kautha", count: 2 },
    { id: "nanded", name: "Nanded Project Leads", count: 3 },
    { id: "archive", name: "Archive / Old Data", count: 3 },
  ]);

  // Upload History list matching reference
  const uploadHistory = useMemo(() => [
    { sr: 1, fileName: "Leads_Nov_01_2026.xlsx", folder: "Nanded Project Leads", date: "01-Nov-2026, 11:20 AM", rows: 1500, valid: 1386, duplicate: 74, invalid: 18, incomplete: 22, assigned: 1386, status: "Imported" },
    { sr: 2, fileName: "Shruti_FB_Oct_30.xlsx", folder: "Facebook Leads", date: "30-Oct-2026, 05:40 PM", rows: 850, valid: 800, duplicate: 32, invalid: 8, incomplete: 10, assigned: 800, status: "Imported" },
    { sr: 3, fileName: "Google Ads_Oct_28.xlsx", folder: "Google Ads", date: "28-Oct-2026, 03:15 PM", rows: 620, valid: 598, duplicate: 12, invalid: 4, incomplete: 6, assigned: 598, status: "Imported" },
    { sr: 4, fileName: "Shivani_Kautha_Oct26.csv", folder: "Shivani Kautha", date: "26-Oct-2026, 11:05 AM", rows: 420, valid: 408, duplicate: 8, invalid: 2, incomplete: 2, assigned: 408, status: "Imported" },
    { sr: 5, fileName: "Old_Campaign_Oct20.xlsx", folder: "Archive / Old Data", date: "20-Oct-2026, 04:30 PM", rows: 1000, valid: 972, duplicate: 18, invalid: 5, incomplete: 5, assigned: 972, status: "Imported" },
  ], []);

  // Column Mapping matching reference
  const [columnMappings, setColumnMappings] = useState([
    { excelCol: "Visit date", sysField: "Visit Date", status: "mapped" },
    { excelCol: "Flat / Plot", sysField: "Requirement Type", status: "mapped" },
    { excelCol: "Name", sysField: "Customer Name", status: "mapped" },
    { excelCol: "Mobile no", sysField: "Mobile Number", status: "mapped" },
    { excelCol: "Budget", sysField: "Budget", status: "mapped" },
    { excelCol: "Requirement & Remark", sysField: "Requirement & Remark", status: "mapped" },
  ]);

  // Data Preview rows (first 5 records)
  const previewRows = useMemo(() => [
    { sr: 1, visitDate: "07-11-2026", flatPlot: "3 BHK", name: "Khune", phone: "8390232383", budget: "70 Lac", remark: "70 लाखांमध्ये संपर्क येणार असे बोलले आहे", project: "Padmanabha", source: "Shruti fb", city: "Nanded", profession: "JOB", enquiryDate: "18-10-2026" },
    { sr: 2, visitDate: "07-11-2026", flatPlot: "3 BHK", name: "Ratnakar Phulari", phone: "9881547440", budget: "-", remark: "Final 2nd floor almost closed", project: "Padmanabha", source: "Shivani kautha", city: "Nanded", profession: "Teacher", enquiryDate: "30-10-2026" },
    { sr: 3, visitDate: "07-11-2026", flatPlot: "3 BHK", name: "Prashant Ramesh Suryakar", phone: "7276761173", budget: "-", remark: "मी आणि माझी wife येणार आहे", project: "Padmanabha", source: "Shruti fb", city: "Nanded", profession: "-", enquiryDate: "25-10-2026" },
  ], []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFile(e.target.files[0]);
      setUploadSuccessMsg(`File "${e.target.files[0].name}" loaded successfully.`);
    }
  };

  const handleCreateFolder = () => {
    const folderName = prompt("Enter new folder name (उदा. Pune FB Campaign):");
    if (folderName?.trim()) {
      setFolders((prev) => [
        ...prev,
        { id: `folder-${Date.now()}`, name: folderName.trim(), count: 0 },
      ]);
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
              <option value="01 Nov 2026 – 30 Nov 2026">01 Nov 2026 – 30 Nov 2026</option>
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
        {/* Step 1: Upload File */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold shadow-2xs whitespace-nowrap">
          <Upload className="w-4 h-4" />
          <span>Upload File<br /><span className="text-[10px] font-normal opacity-90">(Excel / CSV)</span></span>
        </div>
        <span className="text-slate-300 font-bold">&rarr;</span>

        {/* Step 2: Map Columns */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 font-semibold border border-slate-200/70 whitespace-nowrap">
          <FileSpreadsheet className="w-4 h-4 text-slate-500" />
          <span>Map Columns<br /><span className="text-[10px] font-normal text-slate-400">(Match Fields)</span></span>
        </div>
        <span className="text-slate-300 font-bold">&rarr;</span>

        {/* Step 3: Verify Data */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 font-semibold border border-slate-200/70 whitespace-nowrap">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>Verify Data<br /><span className="text-[10px] font-normal text-slate-400">(Duplicate / Invalid)</span></span>
        </div>
        <span className="text-slate-300 font-bold">&rarr;</span>

        {/* Step 4: Assign Leads */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 font-semibold border border-slate-200/70 whitespace-nowrap">
          <Users className="w-4 h-4 text-blue-500" />
          <span>Assign Leads<br /><span className="text-[10px] font-normal text-slate-400">(To Sales Persons)</span></span>
        </div>
        <span className="text-slate-300 font-bold">&rarr;</span>

        {/* Step 5: Import & Complete */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 font-semibold border border-slate-200/70 whitespace-nowrap">
          <Check className="w-4 h-4 text-rose-500" />
          <span>Import & Complete<br /><span className="text-[10px] font-normal text-slate-400">(Add to CRM)</span></span>
        </div>
      </div>

      {/* 3. Main Import Workspace (Left Folder Manager + Right Upload Dropzone & Details) */}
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
              {folders.map((folder) => {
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
              <strong className="text-slate-900 tabular-nums">: 6</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Total Upload Files</span>
              <strong className="text-slate-900 tabular-nums">: 18</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Total Leads (All Files)</span>
              <strong className="text-slate-900 tabular-nums">: 12,486</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Last Upload</span>
              <strong className="text-slate-900 tabular-nums">: 01-Nov-2026, 11:20 AM</strong>
            </div>
          </div>
        </div>

        {/* Right Section (9 Cols): Dropzone, Upload Details, and Auto Validation Summary */}
        <div className="lg:col-span-9 space-y-4 min-w-0">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
            {/* Drag & Drop Zone (5 Cols) */}
            <div className="md:col-span-5 bg-white rounded-2xl border-2 border-dashed border-slate-300 p-5 flex flex-col items-center justify-center text-center space-y-2.5 hover:border-blue-400 transition bg-slate-50/30">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-xs">
                <FileSpreadsheet className="w-7 h-7" />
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
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-2xs transition"
              >
                Choose File
              </button>
              <p className="text-[10px] text-slate-400 font-medium">
                Supported Format : .xlsx, .xls, .csv | Max File Size : 25 MB
              </p>
              {uploadSuccessMsg && (
                <div className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {uploadSuccessMsg}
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
                  <span className="text-slate-900 font-bold truncate">Leads_Nov_01_2026.xlsx</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-slate-400 text-[10px]">Upload Folder</span>
                  <span className="text-slate-900 font-bold truncate">Nanded Project Leads</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-slate-400 text-[10px]">Upload Date</span>
                  <span className="text-slate-900 font-bold">01-Nov-2026, 11:20 AM</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                  <span className="text-slate-500 font-semibold">Total Rows</span>
                  <strong className="text-slate-900 font-black tabular-nums">1,500</strong>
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
                <div className="p-2 rounded-xl bg-emerald-50/80 border border-emerald-200 text-center">
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-base font-black text-slate-900 tabular-nums">1,386</span>
                  </div>
                  <div className="text-[10px] font-bold text-emerald-800">Valid Leads</div>
                </div>

                <div className="p-2 rounded-xl bg-amber-50/80 border border-amber-200 text-center">
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <Users className="w-3.5 h-3.5 text-amber-600" />
                    <span className="text-base font-black text-slate-900 tabular-nums">74</span>
                  </div>
                  <div className="text-[10px] font-bold text-amber-800">Duplicate</div>
                </div>

                <div className="p-2 rounded-xl bg-rose-50/80 border border-rose-200 text-center">
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span className="text-base font-black text-slate-900 tabular-nums">18</span>
                  </div>
                  <div className="text-[10px] font-bold text-rose-800">Invalid Numbers</div>
                </div>

                <div className="p-2 rounded-xl bg-purple-50/80 border border-purple-200 text-center">
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-purple-600" />
                    <span className="text-base font-black text-slate-900 tabular-nums">22</span>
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
                  Upload History / Files (All Uploads)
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
                <select className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium">
                  <option>All Folders</option>
                  <option>Nanded Project Leads</option>
                  <option>Facebook Leads</option>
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
                  {uploadHistory.map((item) => (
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
                          <button type="button" className="p-1 hover:text-blue-600"><Eye className="w-3.5 h-3.5" /></button>
                          <button type="button" className="p-1 hover:text-emerald-600"><Download className="w-3.5 h-3.5" /></button>
                          <button type="button" className="p-1 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
              ✓ 17 of 17 Columns Mapped
            </span>
          </div>

          <div className="space-y-2 pt-2 text-xs">
            {columnMappings.map((cm, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 p-1.5 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span className="font-semibold text-slate-800 truncate">{cm.excelCol}</span>
                </div>
                <span className="text-slate-400 font-bold">&rarr;</span>
                <select
                  defaultValue={cm.sysField}
                  className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-medium text-slate-800 min-w-[170px]"
                >
                  <option value={cm.sysField}>{cm.sysField}</option>
                  <option value="Customer Name">Customer Name</option>
                  <option value="Mobile Number">Mobile Number</option>
                  <option value="Budget">Budget</option>
                  <option value="Requirement Type">Requirement Type</option>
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
              Total Valid Leads : <span className="text-blue-600 font-black">1,386</span>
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

            {/* Equal Distribution Stats Card */}
            <div className="md:col-span-5 bg-emerald-50/60 rounded-xl border border-emerald-200 p-3 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-950 pb-1 border-b border-emerald-200">
                <Users className="w-4 h-4 text-emerald-700" />
                <span>Equal Distribution (12 Users)</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Total Users</span>
                <strong className="text-slate-900 tabular-nums">: 12</strong>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Leads per User</span>
                <strong className="text-slate-900 tabular-nums">: 115</strong>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Assigned Leads</span>
                <strong className="text-slate-900 tabular-nums">: 1,380</strong>
              </div>
              <div className="flex justify-between text-amber-800 font-bold bg-amber-100/70 px-1.5 py-0.5 rounded">
                <span>Remaining (Unassigned)</span>
                <span className="tabular-nums">: 6</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Data Preview Table (First 5 Records from Uploaded File) */}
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
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Download Template (Excel)</span>
          </a>

          <button
            type="button"
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 transition"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>View Import Log (All Files)</span>
          </button>

          <button
            type="button"
            className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50/60 text-amber-900 font-semibold flex items-center gap-1.5 transition text-[11px]"
          >
            <Users className="w-3.5 h-3.5 text-amber-600" />
            <span>Duplicate Report (74 Records)</span>
          </button>

          <button
            type="button"
            className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50/60 text-rose-900 font-semibold flex items-center gap-1.5 transition text-[11px]"
          >
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Invalid Numbers (18 Records)</span>
          </button>

          <button
            type="button"
            className="px-2.5 py-1.5 rounded-lg border border-purple-200 bg-purple-50/60 text-purple-900 font-semibold flex items-center gap-1.5 transition text-[11px]"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-purple-600" />
            <span>Incomplete Data (22 Records)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            alert("1,386 valid leads successfully imported and equally assigned across 12 sales executives!");
            router.push("/leads");
          }}
          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Import & Assign Leads (1,386 Valid Records)</span>
        </button>
      </div>
    </div>
  );
}
