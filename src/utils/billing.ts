/**
 * Billing period utilities.
 *
 * Internal representation: "YYYY-MM"  (stable, locale-independent, sort-safe)
 * Display representation:  "July 2026" (human-readable, for UI rendering only)
 *
 * RULE: Never store or compare using the display form.
 *       Always store "YYYY-MM" and format it at the point of rendering.
 */

/**
 * Returns the current billing period key in "YYYY-MM" format.
 * e.g. → "2026-07" for July 2026.
 *
 * This is the value that should be stored on Invoice.billingPeriod
 * and used in dashboard filter comparisons.
 */
export function getCurrentBillingPeriodKey(): string {
  const now  = new Date();
  const year  = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Formats a "YYYY-MM" period key into a human-readable display string.
 * e.g. "2026-07" → "July 2026"
 *
 * Use at the point of rendering only — never for storage or comparisons.
 */
export function formatBillingPeriod(periodKey: string): string {
  // Guard: if the key is already in legacy format or malformed, return as-is.
  if (!periodKey || !/^\d{4}-\d{2}$/.test(periodKey)) return periodKey;
  const [year, month] = periodKey.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Converts a legacy billing period display string into the stable "YYYY-MM" key.
 * e.g. "July 2026" → "2026-07"
 *
 * Uses a month-name lookup table to avoid locale-sensitive Date parsing.
 * Returns null if the input cannot be recognised.
 */
export function parseLegacyBillingPeriod(display: string): string | null {
  const MONTH_MAP: Record<string, string> = {
    January:   '01', February:  '02', March:     '03',
    April:     '04', May:       '05', June:      '06',
    July:      '07', August:    '08', September: '09',
    October:   '10', November:  '11', December:  '12',
  };

  if (!display) return null;

  // Already in "YYYY-MM" format — return unchanged.
  if (/^\d{4}-\d{2}$/.test(display.trim())) return display.trim();

  const parts = display.trim().split(/\s+/);
  if (parts.length !== 2) return null;

  const [monthName, yearStr] = parts;
  const monthNum = MONTH_MAP[monthName];
  if (!monthNum || !/^\d{4}$/.test(yearStr)) return null;

  return `${yearStr}-${monthNum}`;
}

/**
 * Returns a default invoice due date N calendar days from today.
 * Default: 30 days.
 *
 * Result is an ISO date string: "YYYY-MM-DD".
 */
export function getDefaultDueDate(daysFromNow = 30): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}
