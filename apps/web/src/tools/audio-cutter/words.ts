import { LOAD_FAILED } from "@/lib/load-failed";
import type { Trouble } from "./open-audio";

export const troubles: Record<Trouble | "other", string> = {
  "not-loaded": LOAD_FAILED,
  "not-audio": "This is not a sound file this page can cut. It takes MP3, M4A, AAC, WAV, OGG, Opus, FLAC and WebM.",
  "unknown-codec": "The sound inside this file is in a format this page cannot copy. Convert it to MP3 first.",
  "apple-lossless": "This is Apple Lossless, which this page cannot copy. Convert it to FLAC or WAV first.",
  "packed-wav": "This WAV holds compressed sound, such as ADPCM, which this page cannot copy. Convert it to MP3 first.",
  damaged: "This file could not be read. It may be damaged or cut short. Copy it again and try once more.",
  unreadable: "The browser could not reach this file. If it is in the cloud, download it first and choose it again.",
  other: "The piece could not be written. Close other tabs and try again, or mark a shorter piece.",
};

/** How close to the marks the copy of this file lands. */
export function precisionNote(slack: number): string {
  if (!slack) return "This sound is cut exactly at your marks.";
  // Rounded up, so it is never a promise the file cannot keep.
  const within = (Math.ceil(slack * 100 - 1e-6) / 100).toFixed(2);
  return `The sound is copied, not written again, so the cut lands within ${within} s of your marks.`;
}
