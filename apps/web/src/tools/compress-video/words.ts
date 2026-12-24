import { LOAD_FAILED } from "@/lib/load-failed";
import { longestFor, MB, type Clip, type Plan } from "./plan";
import type { Trouble, Written } from "./write-video";

/** In millions, like the limits: a copy of 9.9 MB has to read as 9.9 beside a limit of 10. Rounded up, so it never reads as less than it is. */
export const megabytes = (bytes: number) => (bytes < MB ? `${Math.ceil(bytes / 1000)} KB` : `${(Math.ceil(bytes / (MB / 10)) / 10).toFixed(1)} MB`);

export const lengthOf = (seconds: number) => {
  const [hours, minutes, rest] = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), Math.floor(seconds % 60)];
  return [hours && `${hours} h`, minutes && `${minutes} min`, (rest || seconds < 60) && !hours && `${rest} s`].filter(Boolean).join(" ") || "0 s";
};

const looks: Record<Plan["look"], string> = {
  same: "It will look the same.",
  good: "It will look good on a phone or a laptop.",
  soft: "It will look a little soft.",
  rough: "It will look rough. A larger size or a shorter video helps.",
};

/** What is going to happen, before anybody presses the button. */
export function forecast(clip: Clip, plan: Plan | null, target: number): string {
  if (clip.bytes <= target) return `It already has ${megabytes(clip.bytes)}. Send it as it is.`;
  if (plan) return `The copy will have ${plan.width} × ${plan.height} pixels. ${looks[plan.look]}`;
  const longest = longestFor(clip, target);
  return `This video is too long for ${target / MB} MB. ${longest > 1 ? `About ${lengthOf(longest)} of it would fit.` : ""} Cut it first, or pick a larger size.`;
}

export const troubles: Record<Trouble | "no-webcodecs" | "over" | "other", string> = {
  "not-loaded": LOAD_FAILED,
  "not-a-video": "This is not a video that a browser can open.",
  undecodable: "This browser cannot open the format inside this video. If it came from an iPhone, try Safari, or Edge on Windows.",
  "no-encoder": "This browser cannot write video. Open this page in Chrome, Edge or Safari.",
  "no-webcodecs": "This browser cannot write video. Open this page in an up to date Chrome, Edge or Safari.",
  over: "It could not be made that small and still be a video. Pick a larger size.",
  other: "The video could not be written. Close other tabs and try again, or pick a larger size.",
};

/** What the visitor should know about the copy, beyond its size. */
export function warningAbout({ isMp4, sound }: Written): string {
  if (sound === "lost") return "This browser could not keep the sound, so the copy is silent. Try Chrome or Edge on a computer.";
  if (!isMp4) return "This browser cannot write MP4, so the copy is a WebM. WhatsApp and older iPhones may not play it. Chrome, Edge and Safari write MP4.";
  return sound === "may-not-play" ? "The sound is in a format that WhatsApp and older iPhones may not play. Chrome and Edge on a computer write one that they do." : "";
}
