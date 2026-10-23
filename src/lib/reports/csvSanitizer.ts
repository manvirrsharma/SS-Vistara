/**
 * CSV Formatting and Formula Injection Defense Utility
 *
 * Spreadsheet applications (Microsoft Excel, LibreOffice Calc, Google Sheets, Apple Numbers)
 * can interpret cells beginning with certain prefix characters as executable formulas or commands.
 * Examples include:
 *   =HYPERLINK(...)
 *   +cmd|' /C ...'
 *   -2+3
 *   @SUM(...)
 *
 * This utility provides RFC-4180 compliant CSV cell formatting with formula injection defense
 * while preserving legitimate numeric values (including negative currency/financial values).
 */

const FORMULA_PREFIX_REGEX = /^[\s\x00-\x1F\x7F]*[=+\-@\t\r]/;

/**
 * Checks whether a given string has formula-injection characteristics
 */
export function isFormulaLike(value: string): boolean {
  if (typeof value !== "string" || value.length === 0) return false;
  return FORMULA_PREFIX_REGEX.test(value);
}

/**
 * Sanitizes and safely quotes a CSV cell value.
 *
 * Behavior:
 * 1. null or undefined -> empty string `""`
 * 2. Numbers (integers, floats, negative values) -> preserved as raw numeric representations without quotes or corruption.
 * 3. Text values:
 *    - If text starts with `=, +, -, @, \t, \r` (even after leading whitespace or control characters):
 *      prefixed with a single quote `'` to instruct spreadsheet software to treat the content strictly as text.
 *    - Quoted with double quotes `"..."` and any internal double quotes are escaped as `""`.
 *    - Embedded commas and newlines (`\n`, `\r`) are safely encapsulated within double quotes according to RFC-4180.
 *
 * Compatibility trade-offs:
 * - Prefixing formula-like strings with `'` ensures high security across Excel, Calc, and Sheets.
 *   In Excel, the leading `'` is hidden in cell display mode and visible only in formula bar.
 *   In plain-text CSV viewers, the leading `'` remains visible.
 * - Legitimate numbers passed as `number` (e.g. -1500.50 or +200) are NOT prefixed with `'` so arithmetic remains functional.
 *   Only non-numeric strings that begin with `-` or `+` (e.g. "-10% promo" or "+91-9876543210") are treated as text and secured.
 */
export function formatCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '""';
  }

  // Preserve pure numeric types (positive or negative) without quotes
  if (typeof value === "number") {
    if (isNaN(value) || !isFinite(value)) return '""';
    return String(value);
  }

  // Handle Date objects
  if (value instanceof Date) {
    return `"${value.toISOString()}"`;
  }

  let str = String(value);

  // If the string represents a strictly valid number (e.g. "-1250.00" or "45000"),
  // and is not preceded by spaces or non-numeric characters, preserve as numeric data
  // but verify it doesn't have multiple signs or formula syntax
  const isPureNumber = /^-?\d+(\.\d+)?$/.test(str.trim());
  if (isPureNumber) {
    return str.trim();
  }

  // If string begins with formula prefix (including after leading whitespace/control chars),
  // prefix with a single quote to neutralize formula evaluation
  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }

  // RFC-4180 escaping: escape double quotes by doubling them
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Formats an array of row values into an RFC-4180 compliant CSV line with CRLF or LF.
 */
export function formatCsvRow(cells: unknown[]): string {
  return cells.map(formatCsvCell).join(",") + "\n";
}
