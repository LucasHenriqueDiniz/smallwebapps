/** From 13 digits before the decimal point a timestamp is in milliseconds; below that, in seconds. */
export function timestampToDate(timestamp: number): Date {
  if (Math.abs(timestamp) >= 1e12) return new Date(timestamp);
  // By way of whole microseconds: times 1000, some fractions land just under
  // their millisecond, and `Date` cuts off what is below one.
  return new Date(Math.round(timestamp * 1e6) / 1e3);
}
