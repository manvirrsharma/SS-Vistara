import * as XLSX from "xlsx";
import {
  LeadImportRow,
  RowValidationError,
  normalizePhone,
  normalizeEmail,
  isValidPhone,
  isValidEmail,
  parseBudgetValue,
} from "./normalize";

// Limits to ensure server stability & prevent resource exhaustion
export const IMPORT_LIMITS = {
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10MB
  MAX_ROW_COUNT: 5000,
  SUPPORTED_MIME_TYPES: [
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/octet-stream", // Fallback for browsers on Windows
  ],
  SUPPORTED_EXTENSIONS: [".csv", ".xlsx", ".xls"],
};

export interface ColumnMapping {
  name: string;
  phone: string;
  email?: string;
  source?: string;
  sourceDetail?: string;
  requirement?: string;
  budgetMin?: string;
  budgetMax?: string;
  preferredLocation?: string;
  preferredConfig?: string;
  notes?: string;
  projectName?: string;
  projectCode?: string;
  campaignName?: string;
  externalLeadId?: string;
}

/**
 * Parses buffer and returns sheets, column headers, and preview rows
 */
export function parseSpreadsheet(
  buffer: Buffer,
  fileName: string
): {
  headers: string[];
  sampleRows: Record<string, any>[];
  totalRows: number;
  allRows: Record<string, any>[];
} {
  // Validate file extension
  const ext = fileName.toLowerCase().slice(fileName.lastIndexOf("."));
  if (!IMPORT_LIMITS.SUPPORTED_EXTENSIONS.includes(ext)) {
    throw new Error(`Unsupported file type '${ext}'. Please upload .xlsx, .xls, or .csv`);
  }

  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("The uploaded spreadsheet contains no sheets.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  // Parse into raw JSON array
  const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, {
    defval: "",
    blankrows: false,
  });

  if (rawRows.length === 0) {
    throw new Error("The uploaded spreadsheet is empty or has no data rows.");
  }

  if (rawRows.length > IMPORT_LIMITS.MAX_ROW_COUNT) {
    throw new Error(
      `File exceeds maximum limit of ${IMPORT_LIMITS.MAX_ROW_COUNT} rows (found ${rawRows.length} rows).`
    );
  }

  // Extract unique headers across records
  const headers = Array.from(
    new Set(
      rawRows.flatMap((row) => Object.keys(row)).filter((h) => h && !h.startsWith("__EMPTY"))
    )
  );

  return {
    headers,
    sampleRows: rawRows.slice(0, 5),
    totalRows: rawRows.length,
    allRows: rawRows,
  };
}

/**
 * Guesses default column mappings from common header names
 */
export function suggestColumnMappings(headers: string[]): Partial<ColumnMapping> {
  const mapping: Partial<ColumnMapping> = {};

  const findMatch = (candidates: string[]) => {
    return headers.find((h) => {
      const clean = h.toLowerCase().replace(/[^a-z0-9]/g, "");
      return candidates.some((c) => clean === c || clean.includes(c));
    });
  };

  mapping.name = findMatch(["name", "buyername", "clientname", "customername", "leadname", "fullname"]);
  mapping.phone = findMatch(["phone", "mobile", "contact", "contactno", "phonenumber", "cell", "tel"]);
  mapping.email = findMatch(["email", "emailaddress", "mail"]);
  mapping.source = findMatch(["source", "leadsource", "channel"]);
  mapping.sourceDetail = findMatch(["sourcedetail", "medium", "subsource"]);
  mapping.requirement = findMatch(["requirement", "type", "purpose", "buyrent"]);
  mapping.budgetMin = findMatch(["budgetmin", "minbudget", "minprice"]);
  mapping.budgetMax = findMatch(["budgetmax", "maxbudget", "maxprice", "budget"]);
  mapping.preferredLocation = findMatch(["location", "preferredlocation", "city", "locality", "area"]);
  mapping.preferredConfig = findMatch(["config", "configuration", "bhk", "bedrooms", "preferredconfig"]);
  mapping.notes = findMatch(["notes", "remarks", "comments", "description"]);
  mapping.projectName = findMatch(["project", "projectname", "building"]);
  mapping.projectCode = findMatch(["projectcode", "code"]);
  mapping.campaignName = findMatch(["campaign", "campaignname", "adname"]);
  mapping.externalLeadId = findMatch(["leadid", "externalid", "id", "refno"]);

  return mapping;
}

/**
 * Validates mapped rows and categorizes them into valid and invalid sets
 */
export function validateMappedRows(
  rows: Record<string, any>[],
  mapping: ColumnMapping
): {
  validRows: LeadImportRow[];
  invalidRows: RowValidationError[];
} {
  const validRows: LeadImportRow[] = [];
  const invalidRows: RowValidationError[] = [];

  rows.forEach((rawRow, index) => {
    const rowNumber = index + 2; // +1 for 0-index, +1 for header row
    const name = String(rawRow[mapping.name] || "").trim();
    const phone = String(rawRow[mapping.phone] || "").trim();
    const email = mapping.email ? String(rawRow[mapping.email] || "").trim() : "";

    // 1. Validate required Buyer Name
    if (!name) {
      invalidRows.push({
        rowNumber,
        field: "name",
        message: "Buyer name is required.",
        rawData: rawRow,
      });
      return;
    }

    // 2. Validate required Phone & format
    if (!phone) {
      invalidRows.push({
        rowNumber,
        field: "phone",
        message: "Phone number is required.",
        rawData: rawRow,
      });
      return;
    }

    if (!isValidPhone(phone)) {
      invalidRows.push({
        rowNumber,
        field: "phone",
        message: `Invalid phone format '${phone}'. Must contain 7 to 15 digits.`,
        rawData: rawRow,
      });
      return;
    }

    // 3. Validate Email format if present
    if (email && !isValidEmail(email)) {
      invalidRows.push({
        rowNumber,
        field: "email",
        message: `Invalid email address format '${email}'.`,
        rawData: rawRow,
      });
      return;
    }

    const normalizedPhone = normalizePhone(phone);
    const normalizedEmail = normalizeEmail(email);

    // 4. Parse budget values
    const budgetMin = mapping.budgetMin ? parseBudgetValue(rawRow[mapping.budgetMin]) : null;
    const budgetMax = mapping.budgetMax ? parseBudgetValue(rawRow[mapping.budgetMax]) : null;

    validRows.push({
      rowNumber,
      name,
      phone,
      normalizedPhone,
      email: email || undefined,
      normalizedEmail: normalizedEmail || undefined,
      source: mapping.source ? String(rawRow[mapping.source] || "").trim() : undefined,
      sourceDetail: mapping.sourceDetail ? String(rawRow[mapping.sourceDetail] || "").trim() : undefined,
      requirement: mapping.requirement ? String(rawRow[mapping.requirement] || "").trim() : "Buy",
      budgetMin,
      budgetMax,
      preferredLocation: mapping.preferredLocation ? String(rawRow[mapping.preferredLocation] || "").trim() : undefined,
      preferredConfig: mapping.preferredConfig ? String(rawRow[mapping.preferredConfig] || "").trim() : undefined,
      notes: mapping.notes ? String(rawRow[mapping.notes] || "").trim() : undefined,
      projectName: mapping.projectName ? String(rawRow[mapping.projectName] || "").trim() : undefined,
      projectCode: mapping.projectCode ? String(rawRow[mapping.projectCode] || "").trim() : undefined,
      campaignName: mapping.campaignName ? String(rawRow[mapping.campaignName] || "").trim() : undefined,
      externalLeadId: mapping.externalLeadId ? String(rawRow[mapping.externalLeadId] || "").trim() : undefined,
      raw: rawRow,
    });
  });

  return { validRows, invalidRows };
}
