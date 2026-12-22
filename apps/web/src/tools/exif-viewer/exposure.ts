/** Shutter speed the way a camera shows it: "1/125s", "0.6s", "30s". */
export function formatExposure(seconds: number): string {
  // Cameras switch from fractions to decimals at about a third of a second.
  return seconds < 0.3 ? `1/${Math.round(1 / seconds)}s` : `${Number(seconds.toFixed(1))}s`;
}
