import { LOAD_FAILED } from "@/lib/load-failed";
import { isPcm, type Trouble } from "./open-audio";

export const troubles: Record<Trouble | "other", string> = {
  "not-loaded": LOAD_FAILED,
  "not-audio": "This is not a sound file this page can cut. It takes MP3, M4A, AAC, WAV, OGG, Opus and FLAC.",
  "unknown-codec": "The sound inside this file is in a format this page cannot copy. Convert it to MP3 or M4A first.",
  damaged: "This file could not be read. It may be damaged or cut short. Copy it again and try once more.",
  unreadable: "The browser could not reach this file. If it is in the cloud, download it first and choose it again.",
  other: "The piece could not be written. Close other tabs and try again, or mark a shorter piece.",
};

/** How close to the marks the copy lands, by what is inside the file. */
export function precisionNote(codec: string): string {
  if (isPcm(codec)) return "A WAV is cut exactly at your marks.";
  const within = codec === "flac" ? "a tenth of a second" : "a few hundredths of a second";
  return `The sound is copied, not written again, so the cut lands within ${within} of your marks.`;
}
