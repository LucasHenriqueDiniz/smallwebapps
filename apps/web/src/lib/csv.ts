/**
 * Reading and writing CSV the way RFC 4180 describes it: a quoted cell may hold
 * the delimiter, line breaks and doubled quotes. Every CSV tool reads through
 * here, so a file parses the same on all of them.
 */

// Sticky, so it only matches at the start of a cell. A quote that never closes
// does not match and stays in the cell as plain text, instead of swallowing the
// rest of the file.
const QUOTED_CELL = / *"([^"]*(?:""[^"]*)*)"/y;

/** Blank lines are dropped. `trim` leaves quoted cells alone: their spaces are data. */
export function parseCsv(text: string, delimiter = ",", trim = true): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let at = 0;

  while (at <= text.length) {
    QUOTED_CELL.lastIndex = at;
    const quoted = QUOTED_CELL.exec(text);
    const start = quoted ? QUOTED_CELL.lastIndex : at;
    let end = start;
    while (end < text.length && text[end] !== delimiter && text[end] !== "\n" && text[end] !== "\r") end++;

    const plain = text.slice(start, end);
    if (quoted) row.push(quoted[1].replace(/""/g, '"') + (plain.trim() ? plain : ""));
    else row.push(trim ? plain.trim() : plain);

    if (text[end] !== delimiter || end >= text.length) {
      if (row.length > 1 || row[0].trim()) rows.push(row);
      row = [];
      if (text[end] === "\r" && text[end + 1] === "\n") end++;
    }
    at = end + 1;
  }

  return rows;
}

export function toCsv(rows: string[][], delimiter = ","): string {
  const needsQuotes = (cell: string) => cell.includes(delimiter) || /["\r\n]/.test(cell);
  return rows
    .map((row) => row.map((cell) => (needsQuotes(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(delimiter))
    .join("\n");
}

/** For what other people wrote: a spreadsheet runs a cell that begins like this, and an apostrophe makes it text. */
export const asText = (cell: string) => (/^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell);

/** The comma, semicolon or tab that occurs most in the first line, quoted cells left out. */
export function detectDelimiter(text: string): string {
  const unquoted = text.replace(/"[^"]*"/g, "");
  const first = unquoted.split(/\r?\n/).find((line) => line.trim()) ?? "";
  const count = (delimiter: string) => first.split(delimiter).length;
  return [",", ";", "\t"].reduce((best, next) => (count(next) > count(best) ? next : best));
}
