/** Message times are held as if they were UTC, so every reading of them says so. */
const day = new Intl.DateTimeFormat("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

export const dayName = (at: number) => day.format(at);
export const shortDay = (at: number) => short.format(at);
export const clock = (at: number) => time.format(at);
/** "2026-12-24", what a date field reads and writes. */
export const dayValue = (at: number) => new Date(at).toISOString().slice(0, 10);
export const isSameDay = (a: number, b: number) => dayValue(a) === dayValue(b);
