import { ascii } from "@/lib/bytes";
import { cleanPng, cleanWebp } from "./chunks";
import { cleanHeif } from "./heif";
import { cleanJpeg } from "./jpeg";

export type PhotoFormat = "jpeg" | "png" | "webp" | "heif";

/** The names a HEIC or an AVIF gives itself, after "ftyp". */
const HEIF_BRANDS = /^(hei[cfmsx]|hev[cmsx]|mif1|msf1|avif|avis)$/;

/** Goes by the content: a HEIC renamed to .jpg is still a HEIC. */
export function formatOf(bytes: Uint8Array): PhotoFormat | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpeg";
  if (ascii(bytes, 1, 3) === "PNG") return "png";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "webp";
  if (ascii(bytes, 4, 4) === "ftyp" && HEIF_BRANDS.test(ascii(bytes, 8, 4))) return "heif";
  return null;
}

const cleaners: Record<PhotoFormat, (bytes: Uint8Array) => Uint8Array> = {
  jpeg: cleanJpeg,
  png: cleanPng,
  webp: cleanWebp,
  heif: cleanHeif,
};

/** The same picture without its notes. Throws when the file is broken. */
export const cleanPhoto = (bytes: Uint8Array, format: PhotoFormat) => cleaners[format](bytes);
