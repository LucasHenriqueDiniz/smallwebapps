/**
 * A .vcf is read as bytes, one letter of this string per byte, because each
 * property may name its own character set and a fold may cut a letter in two.
 */
const CHUNK = 0x8000;

export function asBytesText(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let at = 0; at < bytes.length; at += CHUNK) parts.push(String.fromCharCode(...bytes.subarray(at, at + CHUNK)));
  return parts.join("");
}

const bytesOf = (text: string) => Uint8Array.from(text, (letter) => letter.charCodeAt(0));

/** The whole file, whatever it was saved as. A UTF-16 one is said again in UTF-8. */
export function fileText(bytes: Uint8Array): string {
  const [first, second, third] = bytes;
  const wide = first === 0xff && second === 0xfe ? "utf-16le" : first === 0xfe && second === 0xff ? "utf-16be" : null;
  if (wide) return asBytesText(new TextEncoder().encode(new TextDecoder(wide).decode(bytes)));
  return asBytesText(first === 0xef && second === 0xbb && third === 0xbf ? bytes.subarray(3) : bytes);
}

function reader(charset: string): TextDecoder | null {
  try {
    return new TextDecoder(charset);
  } catch {
    return null;
  }
}

/** The bytes of one value as letters. With no word on it, UTF-8, and the old Windows letters if that fails. */
export function decodeText(raw: string, charset?: string): string {
  // Most values are plain, and there are thousands of them.
  if (!/[^\x00-\x7f]/.test(raw)) return raw;
  const bytes = bytesOf(raw);
  const named = charset ? reader(charset) : null;
  if (named) return named.decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
