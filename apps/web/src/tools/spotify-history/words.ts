/** Numbers, lengths and dates the way the report says them. */
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const number = (value: number) => value.toLocaleString("en-US");
export const count = (value: number, one: string, many = `${one}s`) => `${number(value)} ${value === 1 ? one : many}`;

export const minutesIn = (ms: number) => Math.round(ms / 60_000);

/** "1,204 h", "3 h 20 min", "45 min". */
export function length(ms: number): string {
  const minutes = minutesIn(ms);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours >= 100 ? `${number(Math.round(minutes / 60))} h` : `${hours} h ${minutes % 60} min`;
}

export const hourOfDay = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

const date = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
/** `day` counts from 1970 on the reader's calendar, so it is written as UTC to stay that date. */
export const dayName = (day: number) => date.format(day * 86_400_000);
