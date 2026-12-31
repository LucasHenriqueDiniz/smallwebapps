/** The pictures that travel in the mail and show in its body. */
import type { Part } from "./model";
import { typeOfName } from "./names";
import { contentIdKey } from "./safe";

/** What a browser draws from bytes without running anything. */
export const DRAWN = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/bmp"]);

export const pictureType = ({ name, type }: Part) => [type, typeOfName(name)].find((each) => DRAWN.has(each));

const idOf = ({ contentId }: Part) => (contentId ? contentIdKey(contentId) : "");

/** The pictures a body can name, the first of each name. */
export function picturesOf(parts: readonly Part[]): Map<string, Part> {
  const pictures = new Map<string, Part>();
  for (const part of parts) {
    const id = idOf(part);
    if (id && pictureType(part) && !pictures.has(id)) pictures.set(id, part);
  }
  return pictures;
}

/** The parts to list: all but the pictures the body really shows. */
export function splitParts(parts: readonly Part[], shown: ReadonlySet<string>): Part[] {
  const pictures = picturesOf(parts);
  return parts.filter((part) => !(shown.has(idOf(part)) && pictures.get(idOf(part)) === part));
}

const CHUNK = 32768;

export function dataAddress(part: Part): string {
  const bytes = part.read();
  let binary = "";
  for (let at = 0; at < bytes.length; at += CHUNK) binary += String.fromCharCode(...bytes.subarray(at, at + CHUNK));
  return `data:${pictureType(part)};base64,${btoa(binary)}`;
}
