/**
 * Lead Normalization, Validation, and Formula Injection Defense
 */

// Formula injection dangerous leading characters in Excel/CSV
const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

/**
 * Strips or neutralizes dangerous formula injection prefixes for CSV exports / reports.
 */
export function sanitizeForCsv(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value).trim();
  if (FORMULA_PREFIXES.some((prefix) => str.startsWith(prefix))) {
    // Prefix with single quote to force spreadsheet programs to treat as text
    return `'${str}`;
  }
  return str;
}

/**
 * Normalize phone numbers to standard 10-digit Indian mobile format or clean international digits.
 * Removes spaces, dashes, parentheses, dots, and +91/0 prefixes.
 */
export function normalizePhone(rawPhone: string | null | undefined): string {
  if (!rawPhone) return "";
  let digits = String(rawPhone).replace(/\D/g, "");
  
  // If 11 digits starting with 0, remove the 0
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.substring(1);
  }
  // If 12 digits starting with 91, remove the 91
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.substring(2);
  }
  return digits;
}

/**
 * Validate phone number format (standard 10 digits for Indian mobiles, or 7-15 digits for global).
 */
export function isValidPhone(phone: string): boolean {
  const normalized = normalizePhone(phone);
  // Standard valid phone: 10 digits (typically 6-9 leading in India) or between 7 and 15 digits
  return /^[0-9]{7,15}$/.test(normalized);
}

/**
 * Normalize and clean email addresses.
 */
export function normalizeEmail(rawEmail: string | null | undefined): string {
  if (!rawEmail) return "";
  return String(rawEmail).trim().toLowerCase();
}

/**
 * Validate email format with standard RFC-compliant regex.
 */
export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return true; // Email is optional for leads
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

/**
 * Parse budget strings (supports "45L", "1.5Cr", "50,00,000", "7500000", etc.) into numeric values.
 */
export function parseBudgetValue(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") return isNaN(raw) ? null : raw;

  const clean = String(raw).trim().toLowerCase().replace(/,/g, "").replace(/₹/g, "").replace(/rs\.?/g, "").trim();
  if (!clean) return null;

  // Handle "Cr" or "Crore"
  const crMatch = clean.match(/^([\d.]+)\s*(cr|crore|crores)$/);
  if (crMatch) {
    const val = parseFloat(crMatch[1]);
    return isNaN(val) ? null : Math.round(val * 10000000);
  }

  // Handle "L" or "Lakh" or "Lac"
  const lakhMatch = clean.match(/^([\d.]+)\s*(l|lac|lakh|lakhs)$/);
  if (lakhMatch) {
    const val = parseFloat(lakhMatch[1]);
    return isNaN(val) ? null : Math.round(val * 100000);
  }

  // Handle "K" or "Thousand"
  const kMatch = clean.match(/^([\d.]+)\s*(k|thousand)$/);
  if (kMatch) {
    const val = parseFloat(kMatch[1]);
    return isNaN(val) ? null : Math.round(val * 1000);
  }

  const directNum = parseFloat(clean);
  return isNaN(directNum) ? null : directNum;
}

export interface LeadImportRow {
  rowNumber: number;
  name: string;
  phone: string;
  normalizedPhone: string;
  email?: string;
  normalizedEmail?: string;
  source?: string;
  sourceDetail?: string;
  requirement?: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  preferredLocation?: string;
  preferredConfig?: string;
  notes?: string;
  projectName?: string;
  projectCode?: string;
  unitNumber?: string;
  campaignName?: string;
  externalLeadId?: string;
  raw: Record<string, any>;
}

export interface RowValidationError {
  rowNumber: number;
  field: string;
  message: string;
  rawData?: Record<string, any>;
}
