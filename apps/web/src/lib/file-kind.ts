/**
 * What a file dropped on the home page is, going by its name and type, and which
 * tools open it. Contents are not read here; the tool does that.
 */
export type FileKind = "takeout" | "followers" | "chat" | "archive" | "video" | "pdf" | "image";

export const toolsForKind: Record<FileKind, string[]> = {
  takeout: ["tubetrace"],
  followers: ["instagram-unfollowers"],
  chat: ["whatsapp-chat-viewer"],
  /** A zip whose name says nothing: any of the tools that open one. */
  archive: ["tubetrace", "instagram-unfollowers", "whatsapp-chat-viewer"],
  video: ["compress-video"],
  pdf: ["sign-pdf", "unlock-pdf", "pdf-ocr", "searchable-pdf"],
  image: ["remove-photo-metadata", "blur-photo", "image-to-text", "exif-viewer"],
};

const TAKEOUT = /takeout.*\.zip$|\.(tgz|tar\.gz|json|html?)$/i;
const FOLLOWERS = /^instagram.*\.zip$|^(followers|following)(_\d+)?\.(json|html?)$/i;
const CHAT = /whatsapp.*\.zip$|^_chat\.zip$|\.txt$/i;
const PDF = /\.pdf$/i;
const VIDEO = /\.(mp4|m4v|mov|webm|mkv|avi|3gp)$/i;
const IMAGE = /\.(jpe?g|png|webp|gif|bmp|tiff?|avif|heic|heif)$/i;

export function kindOf({ name, type }: { name: string; type: string }): FileKind | null {
  if (PDF.test(name) || type === "application/pdf") return "pdf";
  if (IMAGE.test(name) || type.startsWith("image/")) return "image";
  if (VIDEO.test(name) || type.startsWith("video/")) return "video";
  if (FOLLOWERS.test(name)) return "followers";
  if (CHAT.test(name)) return "chat";
  if (TAKEOUT.test(name)) return "takeout";
  if (/\.zip$/i.test(name)) return "archive";
  return null;
}

const UNITS = ["bytes", "KB", "MB", "GB"];

export function readableSize(bytes: number): string {
  const unit = bytes < 1024 ? 0 : Math.min(UNITS.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** unit;
  return `${unit === 0 || value >= 100 ? Math.round(value) : value.toFixed(1)} ${UNITS[unit]}`;
}
