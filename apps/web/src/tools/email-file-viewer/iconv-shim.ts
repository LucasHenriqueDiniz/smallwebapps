/**
 * The MSG reader asks for iconv-lite to read old 8-bit text, which needs Node's Buffer.
 * The browser already knows these alphabets, so the build hands it this instead
 * (the alias is in astro.config.mjs).
 */
import { decodeText } from "./codepage";

export const decode = (bytes: Uint8Array, encoding: string) => decodeText(bytes, encoding);

export function encode(): never {
  throw new Error("Writing old text is not needed here.");
}
