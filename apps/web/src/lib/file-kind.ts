/**
 * Which tool opens which file, in one place. The home page offers by it, the file
 * pickers list it, and a tool that goes by the name asks it. Contents are not read here.
 */
const PHOTO = ["jpg", "jpeg", "png", "webp"];
const HEIF = ["heic", "heif", "avif"];
const EXPORT = ["json", "html", "htm"];
const VIDEO = ["mp4", "m4v", "mov", "webm", "mkv", "3gp"];

export const OPENS = {
  // First, so a HEIC is offered the way to open it before anything else.
  "heic-to-jpg": ["heic", "heif"],
  tubetrace: ["zip", "tgz", "tar.gz", ...EXPORT],
  "instagram-unfollowers": ["zip", ...EXPORT],
  "whatsapp-chat-viewer": ["zip", "txt"],
  "spotify-history": ["zip", "json"],
  "compress-video": VIDEO,
  "trim-video": VIDEO,
  "audio-cutter": ["mp3", "m4a", "aac", "wav", "ogg", "opus", "flac", "webm", "weba", "mka"],
  "vcf-to-csv": ["vcf", "vcard"],
  "email-file-viewer": ["eml", "msg", "tnef", "dat"],
  "sign-pdf": ["pdf"],
  "photo-to-scan": [...PHOTO, ...HEIF],
  "unlock-pdf": ["pdf"],
  "redact-pdf": ["pdf"],
  "arrange-pdf-pages": ["pdf"],
  "pdf-ocr": ["pdf"],
  "searchable-pdf": ["pdf"],
  "remove-photo-metadata": [...PHOTO, ...HEIF],
  "exif-viewer": [...PHOTO, ...HEIF, "tif", "tiff"],
  "blur-photo": [...PHOTO, ...HEIF, "gif", "bmp"],
  "passport-photo": [...PHOTO, ...HEIF],
  "image-to-text": [...PHOTO, "bmp", "gif"],
};
export type FileTool = keyof typeof OPENS;
const FILE_TOOLS = Object.keys(OPENS) as FileTool[];

/** These open a picture with the browser's own reader, so a HEIC works in Safari and not in Chrome. */
export const NEEDS_A_PREVIEW: readonly string[] = ["blur-photo", "passport-photo", "photo-to-scan"];

/** For a file whose name does not say. */
const BY_TYPE: Record<string, string> = {
  "application/pdf": "pdf",
  "text/vcard": "vcf",
  "text/x-vcard": "vcf",
  "message/rfc822": "eml",
  "application/vnd.ms-outlook": "msg",
  "application/ms-tnef": "tnef",
  "application/vnd.ms-tnef": "tnef",
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
  "application/json": "json",
  "text/html": "html",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/avif": "avif",
  "image/tiff": "tiff",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "video/x-matroska": "mkv",
  "video/3gpp": "3gp",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "audio/opus": "opus",
  "audio/flac": "flac",
  "audio/x-flac": "flac",
  "audio/webm": "weba",
  "audio/x-matroska": "mka",
};
const ENDINGS = [...new Set(Object.values(OPENS).flat())];

type Named = { name: string; type: string };

/** The ending of a file some tool here opens, without its dot, or undefined. */
export function endingOf({ name, type }: Named): string | undefined {
  const lower = name.toLowerCase();
  return ENDINGS.find((ending) => lower.endsWith(`.${ending}`)) ?? BY_TYPE[type];
}

export const opens = (tool: FileTool, file: Named) => OPENS[tool].includes(endingOf(file) ?? "");

/** What the file picker of a tool lists. It knows the last ending only, so .tar.gz goes in as .gz. */
export function acceptOf(tool: FileTool): string {
  const types = Object.keys(BY_TYPE).filter((type) => OPENS[tool].includes(BY_TYPE[type]));
  return [...OPENS[tool].map((ending) => ending.replace("tar.", "")).map((ending) => `.${ending}`), ...types].join();
}

export type FileKind = "takeout" | "followers" | "listening" | "chat" | "contacts" | "archive" | "video" | "audio" | "email" | "pdf" | "image";

const FOLLOWERS = /^instagram.*\.zip$|^(followers|following|pending_follow_requests)(_\d+)?\.(json|html?)$/i;
const CHAT = /whatsapp.*\.zip$|^_chat\.zip$/i;
const LISTENING = /^my_spotify_data.*\.zip$|^(Streaming_?History.*|endsong_\d+)( \(\d+\))?\.json$/i;

/** What to call the file and which drawing it gets on the home page. */
export function kindOf(file: Named): FileKind | null {
  const ending = endingOf(file);
  if (!ending) return null;
  if (OPENS["sign-pdf"].includes(ending)) return "pdf";
  if (OPENS["compress-video"].includes(ending)) return "video";
  if (OPENS["audio-cutter"].includes(ending)) return "audio";
  if (OPENS["vcf-to-csv"].includes(ending)) return "contacts";
  if (OPENS["email-file-viewer"].includes(ending)) return "email";
  if (FOLLOWERS.test(file.name)) return "followers";
  if (ending === "txt" || CHAT.test(file.name)) return "chat";
  if (LISTENING.test(file.name)) return "listening";
  if (ending === "zip") return /takeout/i.test(file.name) ? "takeout" : "archive";
  return OPENS.tubetrace.includes(ending) ? "takeout" : "image";
}

/** The maker's name on an export says whose it is. A zip with another name could be any of them. */
const MADE_FOR: Partial<Record<FileKind, FileTool>> = { takeout: "tubetrace", followers: "instagram-unfollowers", listening: "spotify-history", chat: "whatsapp-chat-viewer" };

export function toolsFor(file: Named): FileTool[] {
  const kind = kindOf(file);
  const only = kind && MADE_FOR[kind];
  return FILE_TOOLS.filter((tool) => opens(tool, file) && (!only || tool === only));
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
