/** The two files to save: the rankings on screen, and every play that was read. */
import { asText, toCsv } from "@/lib/csv";
import { inTurns, piecesOf, type OnProgress } from "@/tools/tubetrace/turns";
import { KINDS, PRIVATE, SKIP, type History } from "./history";
import { rankOf, type List, type Measure } from "./rank";
import { minutesIn } from "./words";

/** So a spreadsheet reads the accents. */
const BOM = "\ufeff";
const TYPE = "text/csv;charset=utf-8";

const LISTS: [List, string][] = [["artists", "artist"], ["songs", "song"], ["albums", "album"], ["shows", "podcast"]];

export function rankingCsv(history: History, plays: Int32Array, measure: Measure): string {
  const rows = [["list", "place", "name", "artist", "plays", "minutes"]];
  for (const [list, label] of LISTS) {
    rankOf(history, plays, list, measure).forEach((row, i) => rows.push([label, String(i + 1), asText(row.name), asText(row.by), String(row.plays), String(minutesIn(row.ms))]));
  }
  return `${BOM}${toCsv(rows)}\n`;
}

const HISTORY_HEAD = ["ended (UTC)", "type", "title", "artist or show", "album", "milliseconds", "private session", "skipped"];

function historyRow(history: History, i: number): string[] {
  const item = history.item[i] < 0 ? null : history.items[history.item[i]];
  const album = history.album[i] < 0 ? "" : history.albums[history.album[i]].title;
  return [
    new Date(history.end[i]).toISOString().replace(".000Z", "Z"),
    KINDS[history.kind[i]],
    asText(item?.title ?? ""),
    asText(item ? history.names[item.by] : ""),
    asText(album),
    String(history.ms[i]),
    history.flags[i] & PRIVATE ? "yes" : "",
    history.flags[i] & SKIP ? "yes" : "",
  ];
}

/** Every play, private and video ones included, written a piece at a time so the page stays awake. */
export async function historyCsv(history: History, onShare: OnProgress = () => {}): Promise<Blob> {
  const all = Array.from({ length: history.count }, (_, i) => i);
  const parts = [`${BOM}${toCsv([HISTORY_HEAD])}\n`];
  await inTurns(piecesOf(all), (piece) => parts.push(`${toCsv(piece.map((i) => historyRow(history, i)))}\n`), onShare);
  return new Blob(parts, { type: TYPE });
}

export const csvFile = (content: string | Blob, name: string) => new File([content], name, { type: TYPE });
