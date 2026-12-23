/**
 * A PDF date such as `D:20260701195800+02'00'`, for people to read. `date` is
 * what pdf.js makes of it, null when it is not in that format.
 *
 * With a time zone in the file, the moment is shown in the visitor's own zone.
 * Without one nobody can tell which moment it was, so the time stays as written.
 */
export function formatPdfDate(raw: string, date: Date | null, locale?: string, timeZone?: string): string {
  if (!date) return raw;
  if (/[Zz+-]/.test(raw)) return date.toLocaleString(locale, { timeZone, timeZoneName: "short" });
  // pdf.js reads a date with no zone as UTC.
  return `${date.toLocaleString(locale, { timeZone: "UTC" })} (no time zone in the file)`;
}
