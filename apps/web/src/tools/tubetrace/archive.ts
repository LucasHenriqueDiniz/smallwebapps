/**
 * Finding the watch history among the files of a Takeout archive.
 *
 * File and folder names follow the account's language, so a Portuguese export
 * holds `histórico-de-pesquisa` (searches) next to `histórico-de-visualização`
 * (views) and neither name is known here. What the entries link to settles it.
 */

export type ArchiveFile = { path: string; bytes: Uint8Array };

const PREVIEW_BYTES = 32 * 1024;
const textDecoder = new TextDecoder("utf-8");

/** Both ends of the file: the HTML export opens with a stylesheet, before any entry. */
function previewOf(bytes: Uint8Array): string {
  const head = textDecoder.decode(bytes.subarray(0, PREVIEW_BYTES));
  const tail = textDecoder.decode(bytes.subarray(Math.max(PREVIEW_BYTES, bytes.length - PREVIEW_BYTES)));
  return `${head}\n${tail}`.toLowerCase();
}

function scoreHistoryCandidate(path: string, preview: string): number {
  const lower = path.toLowerCase().replace(/\\/g, "/");
  const fileName = lower.split("/").pop() || lower;
  const occurrences = (text: string) => preview.split(text).length - 1;
  let score = 0;

  if (fileName === "watch-history.json") score += 120;
  if (/^watch-history\.html?$/.test(fileName)) score += 110;
  if (fileName === "myactivity.json") score += 80;
  if (lower.includes("youtube")) score += 30;
  if (lower.includes("history") || lower.includes("hist")) score += 20;
  if (lower.includes("takeout")) score += 10;
  if (preview.includes("youtube watch history")) score += 80;
  if (preview.includes("watched ") || preview.includes("content-cell")) score += 40;
  // No "=" at the end of either: the JSON export writes it as \u003d.
  if (occurrences("/watch?v") > occurrences("/results?search_query")) score += 40;

  return score;
}

export function pickHistoryFile(candidates: ArchiveFile[]): { name: string; text: string } {
  const scored = candidates
    .filter(({ path, bytes }) => /\.(json|html?)$/i.test(path) && bytes.length > 0)
    .map(({ path, bytes }) => ({ path, bytes, score: scoreHistoryCandidate(path, previewOf(bytes)) }))
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best) throw new Error("No YouTube watch history file was found in this archive.");

  return { name: best.path, text: textDecoder.decode(best.bytes) };
}
