const LOOK_AHEAD = 24;

/** Whether a short piece of plain text is somewhere in the bytes of a file, with `next` right after it. */
export function holdsText(bytes: Uint8Array, text: string, next = /^/): boolean {
  const wanted = Array.from(text, (letter) => letter.charCodeAt(0));
  for (let at = bytes.indexOf(wanted[0]); at >= 0; at = bytes.indexOf(wanted[0], at + 1)) {
    if (!wanted.every((byte, i) => bytes[at + i] === byte)) continue;
    const end = at + wanted.length;
    if (next.test(String.fromCharCode(...bytes.subarray(end, end + LOOK_AHEAD)))) return true;
  }
  return false;
}
