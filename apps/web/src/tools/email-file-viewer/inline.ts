/** The pictures that travel in the mail and show in its body. */
import type { Part } from "./model";
import { kindOfPart } from "./names";
import { contentIdKey } from "./safe";

/** What a browser draws from bytes without running anything. */
export const DRAWN = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/bmp"]);

export function pictureType(part: Part): string | undefined {
  const kind = kindOfPart(part);
  return DRAWN.has(kind) ? kind : undefined;
}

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

/**
 * A picture is written out in the body once for every place that names it, so the
 * sum of them has an end. A mail's own photographs fit many times over.
 */
const MOST_INLINED = 32_000_000;
/** Four letters of base64 for every three bytes. */
const GROWTH = 4 / 3;

/** `address` answers a content id with a data: address, until the body would be too long. */
export function inliner(pictures: ReadonlyMap<string, Part>, most = MOST_INLINED) {
  const made = new Map<Part, string>();
  /** The pictures some place of the body had to do without. */
  const left = new Set<string>();
  let used = 0;
  const address = (id: string): string | null => {
    const part = pictures.get(id);
    if (!part) return null;
    let url = made.get(part);
    if (!url && used + (part.size ?? 0) * GROWTH <= most) made.set(part, (url = dataAddress(part)));
    if (!url || used + url.length > most) {
      left.add(id);
      return null;
    }
    used += url.length;
    return url;
  };
  return { address, left };
}
