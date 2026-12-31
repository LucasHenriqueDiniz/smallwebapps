import { formatTime } from "@/components/tools/piece/time";
import { LOAD_FAILED } from "@/lib/load-failed";
import type { CutResult } from "./cut-video";
import type { Trouble } from "./open-video";

/** Said before saving, when a copy has to begin ahead of the mark. Null when the difference is not a frame. */
export function keyFrameNote(mark: number, key: number, frame: number): string | null {
  const early = mark - key;
  if (Math.abs(early) <= frame + 1e-6) return null;
  const rest = "A video can only be cut there without writing it again.";
  // The picture of a few files starts a moment after the file does.
  if (early < 0) return `The picture starts at ${formatTime(key)}, so the copy does too.`;
  return `The copy starts at ${formatTime(key)}, ${early.toFixed(1)} s before your mark. ${rest}`;
}

export function leftOutNote(leftOut: CutResult["leftOut"]): string {
  if (!leftOut.length) return "";
  const what = leftOut.every((kind) => kind === "sound") ? "sound" : "picture";
  const count = leftOut.length === 1 ? `One ${what} track` : `${leftOut.length} tracks`;
  return `${count} could not be carried over, so the copy does not have ${leftOut.length === 1 ? "it" : "them"}.`;
}

export const troubles: Record<Trouble | "other", string> = {
  "not-loaded": LOAD_FAILED,
  "not-a-video": "This is not a video this page can cut. It takes MP4, MOV, WebM, MKV and 3GP.",
  "old-picture": "The picture in this video is in an old or unusual format this page cannot copy. Convert it to MP4 (H.264) first.",
  unreadable: "The browser could not reach this file. If it is in the cloud, download it first and choose it again.",
  damaged: "This video could not be read. It may be damaged or cut short. Copy it again from the phone or the camera.",
  other: "The piece could not be written. Close other tabs and try again, or mark a shorter piece.",
};
