/** Attachment names come from strangers, and are shown and saved on their say. */
const TYPES: Record<string, string> = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", bmp: "image/bmp",
  tif: "image/tiff", tiff: "image/tiff", heic: "image/heic", svg: "image/svg+xml", txt: "text/plain", csv: "text/csv", htm: "text/html", html: "text/html",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip", ics: "text/calendar", vcf: "text/vcard", mp3: "audio/mpeg", mp4: "video/mp4", mov: "video/quicktime",
  eml: "message/rfc822", msg: "application/vnd.ms-outlook", dat: "application/ms-tnef", tnef: "application/ms-tnef", rtf: "application/rtf",
};
const WITHOUT_AN_ENDING = "application/octet-stream";

export const extensionOf = (name: string) => /\.([a-z0-9]{1,8})$/i.exec(name)?.[1].toLowerCase() ?? "";
export const typeOfName = (name: string) => TYPES[extensionOf(name)] ?? WITHOUT_AN_ENDING;

// Folders, control characters, and the marks that write a name backwards to hide ".exe".
const UNSAFE = /[\u0000-\u001f\u007f\\/:*?"<>|\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/g;

export function safeName(name: string | null | undefined, fallback: string): string {
  const cleaned = (name ?? "").replace(UNSAFE, "_").replace(/^[\s.]+|[\s.]+$/g, "");
  if (!cleaned) return fallback;
  return cleaned.length <= 180 ? cleaned : `${cleaned.slice(0, 170)}.${extensionOf(cleaned)}`;
}

/** A name for a part that came without one. */
export function nameFor(type: string, number: number): string {
  const ending = Object.keys(TYPES).find((key) => TYPES[key] === type) ?? "bin";
  return `attachment-${number}.${ending}`;
}

/** A message inside a message: it opens in the page. */
export const isMessagePart = ({ name, type }: { name: string; type: string }) =>
  type === "message/rfc822" || type === "application/ms-tnef" || type === "application/vnd.ms-tnef" || ["eml", "msg", "tnef"].includes(extensionOf(name)) || /^winmail\.dat$/i.test(name);
