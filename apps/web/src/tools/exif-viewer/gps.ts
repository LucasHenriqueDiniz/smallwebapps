const TENTHS_PER_DEGREE = 60 * 60 * 10;

/** A coordinate in degrees, minutes and seconds: `23° 33' 1.5" S`. Rounded first, so the seconds never read 60. */
export function toDms(decimal: number, axis: "latitude" | "longitude"): string {
  const tenths = Math.round(Math.abs(decimal) * TENTHS_PER_DEGREE);
  const degrees = Math.floor(tenths / TENTHS_PER_DEGREE);
  const minutes = Math.floor((tenths % TENTHS_PER_DEGREE) / 600);
  const seconds = (tenths % 600) / 10;
  const [positive, negative] = axis === "latitude" ? "NS" : "EW";
  return `${degrees}° ${minutes}' ${seconds.toFixed(1)}" ${decimal >= 0 ? positive : negative}`;
}

/** EXIF writes the height without a sign, and says apart, with a 1, that it is below sea level. */
export function formatAltitude(metres: number, reference?: ArrayLike<number>): string {
  return `${reference?.[0] === 1 ? "-" : ""}${metres.toFixed(1)}m`;
}
