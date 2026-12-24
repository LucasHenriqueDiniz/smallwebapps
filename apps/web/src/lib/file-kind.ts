/**
 * What a file dropped on the home page is, going by its name and type, and which
 * tools open it. Contents are not read here; the tool does that.
 */
export type FileKind = "takeout" | "pdf" | "image";

export const toolsForKind: Record<FileKind, string[]> = {
  takeout: ["tubetrace"],
  pdf: ["sign-pdf", "unlock-pdf", "pdf-ocr", "searchable-pdf"],
  image: ["remove-photo-metadata", "blur-photo", "image-to-text", "exif-viewer"],
};

const TAKEOUT = /\.(zip|tgz|tar\.gz|json|html?)$/i;
const PDF = /\.pdf$/i;
const IMAGE = /\.(jpe?g|png|webp|gif|bmp|tiff?|avif|heic|heif)$/i;

export function kindOf({ name, type }: { name: string; type: string }): FileKind | null {
  if (PDF.test(name) || type === "application/pdf") return "pdf";
  if (IMAGE.test(name) || type.startsWith("image/")) return "image";
  if (TAKEOUT.test(name)) return "takeout";
  return null;
}

const UNITS = ["bytes", "KB", "MB", "GB"];

export function readableSize(bytes: number): string {
  const unit = bytes < 1024 ? 0 : Math.min(UNITS.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** unit;
  return `${unit === 0 || value >= 100 ? Math.round(value) : value.toFixed(1)} ${UNITS[unit]}`;
}
