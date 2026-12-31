/** Times of a recording, written and read the way people write them. */

const unit = (count: number, name: string) => `${count} ${name}${count === 1 ? "" : "s"}`;

function partsOf(seconds: number, decimals: number) {
  // Rounded before it is split, so 59.96 is a minute and not "0:60.0".
  const whole = Number(Math.max(0, seconds).toFixed(decimals));
  return { hours: Math.floor(whole / 3600), minutes: Math.floor((whole % 3600) / 60), rest: Number((whole % 60).toFixed(decimals)) };
}

/** "0:11.8", "1:02:03.5". */
export function formatTime(seconds: number, decimals = 1): string {
  const { hours, minutes, rest } = partsOf(seconds, decimals);
  const last = rest.toFixed(decimals).padStart(decimals ? decimals + 3 : 2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${last}` : `${minutes}:${last}`;
}

/** "1 minute 23.4 seconds", for whoever hears it. */
export function spokenTime(seconds: number, decimals = 1): string {
  const { hours, minutes, rest } = partsOf(seconds, decimals);
  const words = [hours && unit(hours, "hour"), minutes && unit(minutes, "minute"), (rest || (!hours && !minutes)) && unit(rest, "second")];
  return words.filter(Boolean).join(" ");
}

/** Reads "83.4", "1:23.4" or "0:01:23". Null for anything else. */
export function parseTime(text: string): number | null {
  const parts = text.trim().replace(",", ".").split(":");
  if (parts.length > 3) return null;
  let seconds = 0;
  for (const [i, part] of parts.entries()) {
    const isLast = i === parts.length - 1;
    if (!(isLast ? /^(\d+(\.\d*)?|\.\d+)$/ : /^\d+$/).test(part)) return null;
    const value = Number(part);
    // Only the first of them may run past 59.
    if (i > 0 && value >= 60) return null;
    seconds = seconds * 60 + value;
  }
  return seconds;
}
