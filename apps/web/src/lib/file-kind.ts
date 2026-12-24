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

const UNITS = [{ name: "GB", size: 1e9 }, { name: "MB", size: 1e6 }, { name: "KB", size: 1e3 }];

/** In thousands, like a phone, a Mac and most upload limits count. Rounded up, so a size never reads as less than it is. */
export function readableSize(bytes: number): string {
  // From 999.1 KB on it would round up to 1000 KB.
  const unit = UNITS.find(({ size }) => bytes > size * .999);
  if (!unit) return `${bytes} bytes`;
  const { name, size } = unit;
  return `${bytes < 100 * size ? (Math.ceil(bytes / (size / 10)) / 10).toFixed(1) : Math.ceil(bytes / size)} ${name}`;
}
