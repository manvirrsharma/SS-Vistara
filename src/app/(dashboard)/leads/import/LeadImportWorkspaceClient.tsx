"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/StatusBadge";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Users,
  Download,
  Clock,
  Building,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { ColumnMapping } from "@/lib/leadImport/parser";
import { DuplicateResolutionStrategy } from "@/lib/leadImport/commitImport";
import { AssignmentMode } from "@/lib/leadImport/assignment";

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

type Step = "UPLOAD" | "MAPPING" | "VALIDATION_REVIEW" | "CONFIRMATION" | "COMPLETED";

export function LeadImportWorkspaceClient({
  projects,
  staff,
  pastBatches,
  currentUserRole,
}: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("UPLOAD");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // File Upload state
  const [file, setFile] = useState<File | null>(null);
  const [fileDetails, setFileDetails] = useState<{
    fileName: string;
    fileSize: number;
    totalRows: number;
    headers: string[];
    sampleRows: Record<string, any>[];
    allRows: Record<string, any>[];
  } | null>(null);

  // Mapping state
  const [mapping, setMapping] = useState<ColumnMapping>({
    name: "",
    phone: "",
    email: "",
    source: "",
    sourceDetail: "",
    requirement: "",
    budgetMin: "",
    budgetMax: "",
    preferredLocation: "",
    preferredConfig: "",
    notes: "",
    projectName: "",
    projectCode: "",
  });

  // Validation Results state
  const [validationData, setValidationData] = useState<{
    summary: {
      totalRows: number;
      validCount: number;
      invalidCount: number;
      cleanCount: number;
      duplicateCount: number;
      dncCount: number;
    };
    validRows: any[];
    invalidRows: any[];
    cleanRows: any[];
    duplicates: any[];
    dncRows: any[];
    eligibleStaff: StaffOption[];
    distributionPlan: any[];
  } | null>(null);

  // Strategy & Assignment Options
  const [duplicateStrategy, setDuplicateStrategy] = useState<DuplicateResolutionStrategy>("SKIP");
  const [assignmentMode, setAssignmentMode] = useState<AssignmentMode>("EVEN_DISTRIBUTION");
  const [singleAssigneeId, setSingleAssigneeId] = useState<string>(staff[0]?.id || "");
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>(staff.map((s) => s.id));
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");

  // Final Commit Result
  const [commitResult, setCommitResult] = useState<{
    batchId: string;
    totalProcessed: number;
    successCount: number;
    duplicateCount: number;
    errorCount: number;
  } | null>(null);

  // Step 1: Upload & Preview
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setErrorMsg(null);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/leads/import/preview", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process spreadsheet");
      }

      setFile(selectedFile);
      setFileDetails(data);
      // Auto-populate suggested mapping
      setMapping((prev) => ({
        ...prev,
        ...data.suggestedMapping,
      }));

      setStep("MAPPING");
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Validate Mapped Data
  const handleValidateMapping = async () => {
    if (!fileDetails) return;
    if (!mapping.name || !mapping.phone) {
      setErrorMsg("Please select source columns for both Buyer Name and Phone.");
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/leads/import/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: fileDetails.allRows,
          mapping,
          filterStaffIds: selectedStaffIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Validation failed");
      }

      setValidationData(data);
      setStep("VALIDATION_REVIEW");
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Proceed to Confirmation
  const handleProceedToConfirmation = () => {
    setErrorMsg(null);
    setStep("CONFIRMATION");
  };

  // Step 4: Execute Commit
  const handleCommitImport = async () => {
    if (!fileDetails || !validationData) return;

    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/leads/import/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchName: fileDetails.fileName,
          fileSize: fileDetails.fileSize,
          rows: fileDetails.allRows,
          mapping,
          validRows: validationData.validRows,
          invalidRows: validationData.invalidRows,
          duplicateStrategy,
          assignmentMode,
          singleAssigneeId: assignmentMode === "SINGLE_USER" ? singleAssigneeId : undefined,
          distributionStaffIds: assignmentMode === "EVEN_DISTRIBUTION" ? selectedStaffIds : undefined,
          selectedProjectInterestId: selectedProjectId || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to commit import batch");
      }

      setCommitResult(data.result);
      setStep("COMPLETED");
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader
        title="Lead Import & Assignment Workspace"
        subtitle="Upload buyer contact spreadsheets (.xlsx, .csv), resolve duplicates, and distribute leads deterministically to active staff"
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/leads"
              className="px-3 py-1.5 text-xs text-[#4B4D46] hover:text-[#111210] border border-[#E7E5DE] rounded bg-white hover:bg-[#FAF9F5] transition"
            >
              Back to Funnel
            </Link>
          </div>
        }
      />

      {/* Workflow Progress Breadcrumbs */}
      <div className="bg-white border border-[#E7E5DE] rounded px-4 py-3 flex items-center justify-between text-xs font-medium">
        {[
          { key: "UPLOAD", label: "1. Upload File" },
          { key: "MAPPING", label: "2. Column Mapping" },
          { key: "VALIDATION_REVIEW", label: "3. Review & Resolution" },
          { key: "CONFIRMATION", label: "4. Confirm & Commit" },
          { key: "COMPLETED", label: "5. Summary" },
        ].map((item, idx) => {
          const isCurrent = step === item.key;
          return (
            <div
              key={item.key}
              className={`flex items-center gap-1.5 ${
                isCurrent ? "text-[#405B48] font-semibold" : "text-[#8B8D85]"
              }`}
            >
              <span>{item.label}</span>
              {idx < 4 && <span className="text-[#D1CFCA] ml-2">›</span>}
            </div>
          );
        })}
      </div>

      {errorMsg && (
        <div className="bg-[#FAF0F0] border border-[#E5C2C2] text-[#932323] px-4 py-3 rounded text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STEP 1: UPLOAD */}
      {step === "UPLOAD" && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-dashed border-[#D1CFCA] rounded-lg p-10 text-center hover:border-[#405B48] transition">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".csv,.xlsx,.xls"
              className="hidden"
            />
            <FileSpreadsheet className="w-12 h-12 text-[#405B48] mx-auto mb-3" />
            <h3 className="text-sm font-medium text-[#111210] mb-1">
              Select or drop an Excel (.xlsx, .xls) or CSV file
            </h3>
            <p className="text-xs text-[#63655D] mb-4">
              Maximum file size: 10MB • Up to 5,000 rows per batch
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center px-4 py-2 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded shadow-none transition disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                  Reading file...
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 mr-1.5" />
                  Browse File
                </>
              )}
            </button>
          </div>

          {/* Past Import Batches History */}
          <div className="bg-white border border-[#E7E5DE] rounded">
            <div className="px-4 py-3 border-b border-[#E7E5DE] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#405B48]" />
                <h3 className="text-xs font-semibold text-[#111210]">Recent Import Batches</h3>
              </div>
            </div>
            {pastBatches.length === 0 ? (
              <p className="p-4 text-xs text-[#8B8D85] text-center">No past import batches recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF9F5] text-[#4B4D46] border-b border-[#E7E5DE]">
                      <th className="py-2.5 px-3 font-medium">File Name</th>
                      <th className="py-2.5 px-3 font-medium">Imported By</th>
                      <th className="py-2.5 px-3 font-medium">Total Rows</th>
                      <th className="py-2.5 px-3 font-medium">Success</th>
                      <th className="py-2.5 px-3 font-medium">Duplicates</th>
                      <th className="py-2.5 px-3 font-medium">Errors</th>
                      <th className="py-2.5 px-3 font-medium">Date</th>
                      <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E5DE]">
                    {pastBatches.map((b) => (
                      <tr key={b.id} className="hover:bg-[#FAF9F5]">
                        <td className="py-2 px-3 font-medium text-[#111210]">{b.fileName}</td>
                        <td className="py-2 px-3 text-[#4B4D46]">{b.importedByName}</td>
                        <td className="py-2 px-3 text-[#111210]">{b.totalRows}</td>
                        <td className="py-2 px-3 text-[#2C4233] font-medium">{b.successCount}</td>
                        <td className="py-2 px-3 text-[#B45309]">{b.duplicateCount}</td>
                        <td className="py-2 px-3 text-[#B91C1C]">
                          {b.errorCount > 0 ? (
                            <span className="font-medium">{b.errorCount}</span>
                          ) : (
                            0
                          )}
                        </td>
                        <td className="py-2 px-3 text-[#63655D]">
                          {new Date(b.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2 px-3 text-right">
                          {b.errorCount > 0 && (
                            <a
                              href={`/api/leads/import/batches/${b.id}/errors`}
                              download
                              className="inline-flex items-center text-[11px] text-[#405B48] hover:underline"
                            >
                              <Download className="w-3 h-3 mr-1" />
                              Error CSV
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: COLUMN MAPPING */}
      {step === "MAPPING" && fileDetails && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E7E5DE] rounded p-4">
            <h3 className="text-xs font-semibold text-[#111210] mb-1">
              File: {fileDetails.fileName} ({fileDetails.totalRows} data rows detected)
            </h3>
            <p className="text-xs text-[#63655D] mb-4">
              Map the columns from your uploaded file to EstateCore lead fields.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Required Buyer Name */}
              <div>
                <label className="block text-xs font-medium text-[#111210] mb-1">
                  Buyer Name <span className="text-red-500">*</span>
                </label>
                <select
                  value={mapping.name}
                  onChange={(e) => setMapping({ ...mapping, name: e.target.value })}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210]"
                >
                  <option value="">-- Select Source Column --</option>
                  {fileDetails.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Required Phone */}
              <div>
                <label className="block text-xs font-medium text-[#111210] mb-1">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <select
                  value={mapping.phone}
                  onChange={(e) => setMapping({ ...mapping, phone: e.target.value })}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210]"
                >
                  <option value="">-- Select Source Column --</option>
                  {fileDetails.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-medium text-[#111210] mb-1">Email Address</label>
                <select
                  value={mapping.email || ""}
                  onChange={(e) => setMapping({ ...mapping, email: e.target.value })}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210]"
                >
                  <option value="">-- None / Optional --</option>
                  {fileDetails.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Lead Source */}
              <div>
                <label className="block text-xs font-medium text-[#111210] mb-1">Lead Source</label>
                <select
                  value={mapping.source || ""}
                  onChange={(e) => setMapping({ ...mapping, source: e.target.value })}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210]"
                >
                  <option value="">-- None / Default (OTHER) --</option>
                  {fileDetails.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Budget Min / Max */}
              <div>
                <label className="block text-xs font-medium text-[#111210] mb-1">Budget / Max Price</label>
                <select
                  value={mapping.budgetMax || ""}
                  onChange={(e) => setMapping({ ...mapping, budgetMax: e.target.value })}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210]"
                >
                  <option value="">-- None / Optional --</option>
                  {fileDetails.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Preferred Location */}
              <div>
                <label className="block text-xs font-medium text-[#111210] mb-1">Preferred Location</label>
                <select
                  value={mapping.preferredLocation || ""}
                  onChange={(e) => setMapping({ ...mapping, preferredLocation: e.target.value })}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210]"
                >
                  <option value="">-- None / Optional --</option>
                  {fileDetails.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Preferred Config */}
              <div>
                <label className="block text-xs font-medium text-[#111210] mb-1">Configuration (BHK)</label>
                <select
                  value={mapping.preferredConfig || ""}
                  onChange={(e) => setMapping({ ...mapping, preferredConfig: e.target.value })}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210]"
                >
                  <option value="">-- None / Optional --</option>
                  {fileDetails.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-[#111210] mb-1">Remarks / Notes</label>
                <select
                  value={mapping.notes || ""}
                  onChange={(e) => setMapping({ ...mapping, notes: e.target.value })}
                  className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210]"
                >
                  <option value="">-- None / Optional --</option>
                  {fileDetails.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Sample Rows Preview */}
          <div className="bg-white border border-[#E7E5DE] rounded p-4">
            <h4 className="text-xs font-semibold text-[#111210] mb-2">First 5 Sample Rows</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5] text-[#4B4D46] border-b border-[#E7E5DE]">
                    {fileDetails.headers.slice(0, 6).map((h) => (
                      <th key={h} className="py-2 px-3 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5DE]">
                  {fileDetails.sampleRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#FAF9F5]">
                      {fileDetails.headers.slice(0, 6).map((h) => (
                        <td key={h} className="py-1.5 px-3 text-[#111210]">
                          {String(row[h] || "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={() => setStep("UPLOAD")}
              className="px-3.5 py-1.5 text-xs font-medium text-[#4B4D46] hover:text-[#111210] border border-[#E7E5DE] rounded bg-white hover:bg-[#FAF9F5]"
            >
              Back
            </button>
            <button
              type="button"
              disabled={loading || !mapping.name || !mapping.phone}
              onClick={handleValidateMapping}
              className="inline-flex items-center px-4 py-1.5 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded shadow-none transition disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                  Validating...
                </>
              ) : (
                <>
                  Validate Data
                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: VALIDATION REVIEW & DUPLICATE RESOLUTION */}
      {step === "VALIDATION_REVIEW" && validationData && (
        <div className="space-y-6">
          {/* Summary Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-[#E7E5DE] rounded p-3">
              <span className="text-[11px] text-[#63655D] block">Total Mapped Rows</span>
              <span className="text-base font-semibold text-[#111210]">
                {validationData.summary.totalRows}
              </span>
            </div>
            <div className="bg-white border border-[#E7E5DE] rounded p-3">
              <span className="text-[11px] text-[#2C4233] block">New Unique Leads</span>
              <span className="text-base font-semibold text-[#2C4233]">
                {validationData.summary.cleanCount}
              </span>
            </div>
            <div className="bg-white border border-[#E7E5DE] rounded p-3">
              <span className="text-[11px] text-[#B45309] block">Duplicate Matches</span>
              <span className="text-base font-semibold text-[#B45309]">
                {validationData.summary.duplicateCount}
              </span>
            </div>
            <div className="bg-white border border-[#E7E5DE] rounded p-3">
              <span className="text-[11px] text-[#B91C1C] block">Invalid / Corrupt Rows</span>
              <span className="text-base font-semibold text-[#B91C1C]">
                {validationData.summary.invalidCount}
              </span>
            </div>
          </div>

          {/* Do Not Call warning if applicable */}
          {validationData.summary.dncCount > 0 && (
            <div className="bg-[#FAF0F0] border border-[#E5C2C2] text-[#932323] p-3 rounded text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
              <span>
                <strong>{validationData.summary.dncCount} rows</strong> match existing contacts flagged
                with &quot;Do Not Call&quot;. To protect customer compliance, these rows are excluded
                from outbound queue assignment.
              </span>
            </div>
          )}

          {/* Strategy Selection */}
          <div className="bg-white border border-[#E7E5DE] rounded p-4 space-y-4">
            <h3 className="text-xs font-semibold text-[#111210]">
              Select Duplicate Resolution Strategy
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label
                className={`border rounded p-3 cursor-pointer text-xs flex flex-col justify-between ${
                  duplicateStrategy === "SKIP"
                    ? "border-[#405B48] bg-[#F4F7F4]"
                    : "border-[#E7E5DE] hover:bg-[#FAF9F5]"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <input
                    type="radio"
                    name="strategy"
                    checked={duplicateStrategy === "SKIP"}
                    onChange={() => setDuplicateStrategy("SKIP")}
                  />
                  <span className="font-medium text-[#111210]">Skip Duplicates (Recommended)</span>
                </div>
                <p className="text-[11px] text-[#63655D] pl-5">
                  Do not import rows that match an existing contact or previous row. Existing records remain unchanged.
                </p>
              </label>

              <label
                className={`border rounded p-3 cursor-pointer text-xs flex flex-col justify-between ${
                  duplicateStrategy === "UPDATE"
                    ? "border-[#405B48] bg-[#F4F7F4]"
                    : "border-[#E7E5DE] hover:bg-[#FAF9F5]"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <input
                    type="radio"
                    name="strategy"
                    checked={duplicateStrategy === "UPDATE"}
                    onChange={() => setDuplicateStrategy("UPDATE")}
                  />
                  <span className="font-medium text-[#111210]">Non-Destructive Update</span>
                </div>
                <p className="text-[11px] text-[#63655D] pl-5">
                  Append new notes and fill unset budget specs. Never overwrites ownership, stage, or call history.
                </p>
              </label>

              <label
                className={`border rounded p-3 cursor-pointer text-xs flex flex-col justify-between ${
                  duplicateStrategy === "FLAG_REVIEW"
                    ? "border-[#405B48] bg-[#F4F7F4]"
                    : "border-[#E7E5DE] hover:bg-[#FAF9F5]"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <input
                    type="radio"
                    name="strategy"
                    checked={duplicateStrategy === "FLAG_REVIEW"}
                    onChange={() => setDuplicateStrategy("FLAG_REVIEW")}
                  />
                  <span className="font-medium text-[#111210]">Flag for Manual Review</span>
                </div>
                <p className="text-[11px] text-[#63655D] pl-5">
                  Create new lead record marked with &quot;MANUAL_REVIEW_REQUIRED&quot; status for manager inspection.
                </p>
              </label>
            </div>
          </div>

          {/* Assignment Mode Selection */}
          <div className="bg-white border border-[#E7E5DE] rounded p-4 space-y-4">
            <h3 className="text-xs font-semibold text-[#111210]">Lead Distribution Mode</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label
                className={`border rounded p-3 cursor-pointer text-xs flex flex-col justify-between ${
                  assignmentMode === "EVEN_DISTRIBUTION"
                    ? "border-[#405B48] bg-[#F4F7F4]"
                    : "border-[#E7E5DE] hover:bg-[#FAF9F5]"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <input
                    type="radio"
                    name="assignment"
                    checked={assignmentMode === "EVEN_DISTRIBUTION"}
                    onChange={() => setAssignmentMode("EVEN_DISTRIBUTION")}
                  />
                  <span className="font-medium text-[#111210]">Even Round-Robin Distribution</span>
                </div>
                <p className="text-[11px] text-[#63655D] pl-5">
                  Equally distributes leads across selected active staff members based on current workload.
                </p>
              </label>

              <label
                className={`border rounded p-3 cursor-pointer text-xs flex flex-col justify-between ${
                  assignmentMode === "SINGLE_USER"
                    ? "border-[#405B48] bg-[#F4F7F4]"
                    : "border-[#E7E5DE] hover:bg-[#FAF9F5]"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <input
                    type="radio"
                    name="assignment"
                    checked={assignmentMode === "SINGLE_USER"}
                    onChange={() => setAssignmentMode("SINGLE_USER")}
                  />
                  <span className="font-medium text-[#111210]">Assign All to Single User</span>
                </div>
                <p className="text-[11px] text-[#63655D] pl-5">
                  Directs all newly imported leads to one specific staff member.
                </p>
              </label>

              <label
                className={`border rounded p-3 cursor-pointer text-xs flex flex-col justify-between ${
                  assignmentMode === "MANUAL"
                    ? "border-[#405B48] bg-[#F4F7F4]"
                    : "border-[#E7E5DE] hover:bg-[#FAF9F5]"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <input
                    type="radio"
                    name="assignment"
                    checked={assignmentMode === "MANUAL"}
                    onChange={() => setAssignmentMode("MANUAL")}
                  />
                  <span className="font-medium text-[#111210]">Unassigned / Manual Later</span>
                </div>
                <p className="text-[11px] text-[#63655D] pl-5">
                  Leaves leads in the general unassigned queue for manual allocation in the sales funnel.
                </p>
              </label>
            </div>

            {/* Config for Single User */}
            {assignmentMode === "SINGLE_USER" && (
              <div className="pt-2">
                <label className="block text-xs font-medium text-[#111210] mb-1">
                  Select Staff Member
                </label>
                <select
                  value={singleAssigneeId}
                  onChange={(e) => setSingleAssigneeId(e.target.value)}
                  className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] w-full md:w-1/2"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role.replace("_", " ")}) - {s.assignedCount} active leads
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Optional Project Association */}
            <div className="pt-2">
              <label className="block text-xs font-medium text-[#111210] mb-1">
                Optional: Associate with Project Campaign
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="bg-[#FAF9F5] border border-[#E7E5DE] rounded px-3 py-1.5 text-xs text-[#111210] w-full md:w-1/2"
              >
                <option value="">-- No Specific Project --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} [{p.code}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Invalid Rows Table if any */}
          {validationData.invalidRows.length > 0 && (
            <div className="bg-white border border-[#E5C2C2] rounded p-4">
              <div className="flex items-center gap-2 mb-2 text-[#932323]">
                <XCircle className="w-4 h-4" />
                <h4 className="text-xs font-semibold">
                  Invalid Rows ({validationData.invalidRows.length} errors)
                </h4>
              </div>
              <p className="text-xs text-[#63655D] mb-3">
                These rows have missing or malformed required fields and will be logged to the error report.
              </p>
              <div className="max-h-48 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF0F0] text-[#932323] border-b border-[#E5C2C2]">
                      <th className="py-1.5 px-2">Row</th>
                      <th className="py-1.5 px-2">Field</th>
                      <th className="py-1.5 px-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E5DE]">
                    {validationData.invalidRows.slice(0, 10).map((err, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 px-2 text-[#111210] font-medium">{err.rowNumber}</td>
                        <td className="py-1.5 px-2 text-[#63655D]">{err.field}</td>
                        <td className="py-1.5 px-2 text-[#932323]">{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={() => setStep("MAPPING")}
              className="px-3.5 py-1.5 text-xs font-medium text-[#4B4D46] hover:text-[#111210] border border-[#E7E5DE] rounded bg-white hover:bg-[#FAF9F5]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleProceedToConfirmation}
              className="inline-flex items-center px-4 py-1.5 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded shadow-none transition"
            >
              Proceed to Confirmation
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: FINAL CONFIRMATION */}
      {step === "CONFIRMATION" && fileDetails && validationData && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E7E5DE] rounded p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#111210]">
              Confirm Lead Import Execution
            </h3>
            <p className="text-xs text-[#63655D]">
              Please review the import configuration before committing records to the database.
            </p>

            <div className="bg-[#FAF9F5] border border-[#E7E5DE] rounded p-4 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-[#E7E5DE]">
                <span className="text-[#63655D]">File Name:</span>
                <span className="font-medium text-[#111210]">{fileDetails.fileName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E7E5DE]">
                <span className="text-[#63655D]">New Unique Leads to Insert:</span>
                <span className="font-medium text-[#2C4233]">{validationData.summary.cleanCount}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E7E5DE]">
                <span className="text-[#63655D]">Duplicate Handling Strategy:</span>
                <span className="font-medium text-[#B45309]">
                  {duplicateStrategy === "SKIP"
                    ? `SKIP (${validationData.summary.duplicateCount} records skipped)`
                    : duplicateStrategy === "UPDATE"
                    ? `NON-DESTRUCTIVE UPDATE (${validationData.summary.duplicateCount} records refreshed)`
                    : `FLAG FOR MANUAL REVIEW (${validationData.summary.duplicateCount} created as flagged)`}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E7E5DE]">
                <span className="text-[#63655D]">Lead Distribution Mode:</span>
                <span className="font-medium text-[#111210]">
                  {assignmentMode === "EVEN_DISTRIBUTION"
                    ? "Even Round-Robin Distribution"
                    : assignmentMode === "SINGLE_USER"
                    ? `Assigned to ${staff.find((s) => s.id === singleAssigneeId)?.name || "Single User"}`
                    : "Unassigned Queue"}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#63655D]">Invalid Rows to Log as Errors:</span>
                <span className="font-medium text-[#B91C1C]">{validationData.summary.invalidCount}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={() => setStep("VALIDATION_REVIEW")}
              className="px-3.5 py-1.5 text-xs font-medium text-[#4B4D46] hover:text-[#111210] border border-[#E7E5DE] rounded bg-white hover:bg-[#FAF9F5]"
            >
              Back
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleCommitImport}
              className="inline-flex items-center px-5 py-2 text-xs font-semibold text-white bg-[#405B48] hover:bg-[#344A3A] rounded shadow-none transition disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin mr-1.5" />
                  Committing Transaction...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-1.5" />
                  Commit Import Batch
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: COMPLETED SUMMARY */}
      {step === "COMPLETED" && commitResult && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E7E5DE] rounded p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-[#EDF2EC] rounded-full flex items-center justify-center mx-auto text-[#405B48]">
              <CheckCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#111210]">Import Batch Completed</h3>
            <p className="text-xs text-[#63655D] max-w-md mx-auto">
              Your leads have been transactionally processed, deduplicated, and assigned to active team members.
            </p>

            <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto py-3">
              <div className="bg-[#FAF9F5] border border-[#E7E5DE] rounded p-3">
                <span className="text-[11px] text-[#2C4233] block">Processed & Active</span>
                <span className="text-lg font-semibold text-[#2C4233]">
                  {commitResult.successCount}
                </span>
              </div>
              <div className="bg-[#FAF9F5] border border-[#E7E5DE] rounded p-3">
                <span className="text-[11px] text-[#B45309] block">Duplicates</span>
                <span className="text-lg font-semibold text-[#B45309]">
                  {commitResult.duplicateCount}
                </span>
              </div>
              <div className="bg-[#FAF9F5] border border-[#E7E5DE] rounded p-3">
                <span className="text-[11px] text-[#B91C1C] block">Errors</span>
                <span className="text-lg font-semibold text-[#B91C1C]">
                  {commitResult.errorCount}
                </span>
              </div>
            </div>

            <div className="flex justify-center items-center gap-3 pt-2">
              {commitResult.errorCount > 0 && (
                <a
                  href={`/api/leads/import/batches/${commitResult.batchId}/errors`}
                  download
                  className="inline-flex items-center px-4 py-2 text-xs font-medium text-[#405B48] bg-white border border-[#405B48] rounded hover:bg-[#FAF9F5]"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Download Error CSV
                </a>
              )}

              <Link
                href="/leads"
                className="inline-flex items-center px-4 py-2 text-xs font-medium text-white bg-[#405B48] hover:bg-[#344A3A] rounded transition"
              >
                Go to Sales Funnel
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
