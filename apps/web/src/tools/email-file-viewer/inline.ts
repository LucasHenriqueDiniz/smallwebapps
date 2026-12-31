/** The pictures that travel in the mail and show in its body. */
import type { Mail, Part } from "./model";
import { typeOfName } from "./names";
import { contentIdKey, namedContentIds } from "./safe";

/** What a browser draws from bytes without running anything. */
export const DRAWN = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/bmp"]);

export const pictureType = ({ name, type }: Part) => [type, typeOfName(name)].find((each) => DRAWN.has(each));

export function splitParts({ html, parts }: Pick<Mail, "html" | "parts">) {
  const named = html ? namedContentIds(html) : new Set<string>();
  const inBody = new Map<string, Part>();
  const listed: Part[] = [];
  for (const part of parts) {
    const id = part.contentId ? contentIdKey(part.contentId) : "";
    if (id && named.has(id) && pictureType(part)) inBody.set(id, part);
    else listed.push(part);
  }
  return { inBody, listed };
}

const CHUNK = 32768;

export function dataAddress(part: Part): string {
  const bytes = part.read();
  let binary = "";
  for (let at = 0; at < bytes.length; at += CHUNK) binary += String.fromCharCode(...bytes.subarray(at, at + CHUNK));
  return `data:${pictureType(part)};base64,${btoa(binary)}`;
}
