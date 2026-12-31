/**
 * Putting folded lines back together. Versions 3.0 and 4.0 begin a continuation
 * with a space that is not part of the text, 2.1 keeps it, and quoted-printable
 * ends a line with "=" to say it goes on.
 */
const BINARY = /;(ENCODING=)?(BASE64|B)(;|:|$)/i;
const QUOTED = /;(ENCODING=)?QUOTED-PRINTABLE(;|:|$)/i;

const headOf = (line: string) => line.slice(0, line.indexOf(":") + 1);

/** One entry per property. A picture or a sound keeps its first line only: the rest is never read. */
export function unfold(text: string): string[] {
  const lines: string[] = [];
  let current: string | null = null;
  let [isQuoted, isBinary, isOld] = [false, false, false];
  for (const line of text.split(/\r\n|\r|\n/)) {
    if (current !== null && isQuoted && current.endsWith("=")) {
      current = current.slice(0, -1) + line;
    } else if (current !== null && (line.startsWith(" ") || line.startsWith("\t"))) {
      if (!isBinary) current += isOld ? line : line.slice(1);
    } else if (current !== null && isBinary && line !== "" && !line.includes(":")) {
      continue;
    } else if (line !== "") {
      if (current !== null) lines.push(current);
      current = line;
      const head = headOf(line);
      [isQuoted, isBinary] = [QUOTED.test(head), BINARY.test(head)];
      if (/^VERSION:/i.test(line)) isOld = line.includes("2.1");
      else if (/^BEGIN:/i.test(line)) isOld = false;
    }
  }
  if (current !== null) lines.push(current);
  return lines;
}
