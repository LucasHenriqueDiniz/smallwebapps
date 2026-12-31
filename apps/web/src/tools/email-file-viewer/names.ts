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

/** Endings a computer runs, or installs from, when the file is opened. */
const RUNNING = new Set(["exe", "scr", "com", "pif", "cpl", "bat", "cmd", "msi", "msp", "js", "jse", "vbs", "vbe", "wsf", "wsh", "ps1", "hta", "lnk", "jar", "reg", "iso", "img", "dmg", "pkg", "app", "apk", "docm", "xlsm", "pptm"]);
/** The ending that makes this a file that runs, or nothing. */
export const runsAs = (name: string) => (RUNNING.has(extensionOf(name)) ? extensionOf(name) : "");

type Named = { name: string; type: string };

/**
 * What an attachment is. The sender declares what they like, and the ending of the
 * name is what the computer will go by, so the declared type only counts when the
 * ending says nothing (.dat is one that says nothing).
 */
export function kindOfPart({ name, type }: Named): string {
  if (runsAs(name)) return WITHOUT_AN_ENDING;
  if (/^winmail\.dat$/i.test(name)) return "application/ms-tnef";
  const ending = extensionOf(name);
  return (ending !== "dat" && TYPES[ending]) || type;
}

export const isPdf = (part: Named) => kindOfPart(part) === "application/pdf";

// Folders, control characters, and the marks that write a name backwards to hide ".exe".
const UNSAFE = /[\u0000-\u001f\u007f\\/:*?"<>|\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/g;

const EDGE = /[\s.]/;
/** Longer than any name that is kept, short enough to work on. */
const MOST_READ = 1000;

/** Spaces and dots off both ends, walked by hand: a pattern anchored at the end would try every start. */
function trimEdges(name: string): string {
  let from = 0;
  let to = name.length;
  while (from < to && EDGE.test(name[from])) from++;
  while (to > from && EDGE.test(name[to - 1])) to--;
  return name.slice(from, to);
}

export function safeName(name: string | null | undefined, fallback: string): string {
  const given = name ?? "";
  // A very long name loses its middle, and keeps its ending.
  const short = given.length > MOST_READ ? `${given.slice(0, MOST_READ)}${given.slice(-20)}` : given;
  const cleaned = trimEdges(short.replace(UNSAFE, "_"));
  if (!cleaned) return fallback;
  return cleaned.length <= 180 ? cleaned : `${cleaned.slice(0, 170)}.${extensionOf(cleaned)}`;
}

/** A name for a part that came without one. */
export function nameFor(type: string, number: number): string {
  const ending = Object.keys(TYPES).find((key) => TYPES[key] === type) ?? "bin";
  return `attachment-${number}.${ending}`;
}

const MESSAGES = new Set(["message/rfc822", "application/vnd.ms-outlook", "application/ms-tnef", "application/vnd.ms-tnef"]);
/** A message inside a message: it opens in the page. */
export const isMessagePart = (part: Named) => MESSAGES.has(kindOfPart(part));
