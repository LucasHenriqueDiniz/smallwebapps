// Down to the minute; the seconds and the zone may be missing. `Z00'00'` is a common way to write UTC.
const PDF_DATE = /^(?:D:)?(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?(Z|[+-]\d\d)?'?(\d\d)?'?$/;

/**
 * A PDF date such as `D:20260701195800+02'00'`, for people to read. Text in any
 * other form comes back as it is.
 *
 * With a time zone in the file, the moment is shown in the visitor's own zone.
 * Without one nobody can tell which moment it was, so the time stays as written.
 */
export function formatPdfDate(raw: string, locale?: string, timeZone?: string): string {
  const parts = PDF_DATE.exec(raw.replace(/^(.*Z)00'?00'?$/, "$1"));
  if (!parts) return raw;
  const [, year, month, day, hour, minute, second = "00", zone, zoneMinutes = "00"] = parts;
  const offset = !zone || zone === "Z" ? "Z" : `${zone}:${zoneMinutes}`;
  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}${offset}`);
  if (Number.isNaN(date.getTime())) return raw;
  return zone
    ? date.toLocaleString(locale, { timeZone, timeZoneName: "short" })
    : `${date.toLocaleString(locale, { timeZone: "UTC" })} (no time zone in the file)`;
}
