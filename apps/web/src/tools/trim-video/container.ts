/** A piece comes out in the same kind of file it was cut from. */

export type Container = "mp4" | "mov" | "webm" | "mkv";

export const TYPES: Record<Container, string> = { mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mkv: "video/x-matroska" };

/** By what is inside, not by the name: phones and apps get the ending wrong. Null for a kind this page does not write. */
export function containerFor(name: string, format: string): Container | null {
  if (format === "WebM") return "webm";
  if (format === "Matroska") return "mkv";
  // MP4 and MOV are nearly the same inside, and a file called .mov is expected to stay one. 3GP and M4V become MP4.
  if (format === "MP4" || format === "QuickTime File Format") return /\.(mov|qt)$/i.test(name) ? "mov" : "mp4";
  return null;
}

export const trimmedName = (name: string, container: Container) => `${name.replace(/\.[^.]+$/, "") || "video"}-trimmed.${container}`;
