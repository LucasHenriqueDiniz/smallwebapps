/**
 * From the file a visitor hands over to its watch entries, in the browser tab.
 *
 * Takes what Takeout sends (.zip, .tgz) or the history file on its own. The JSON
 * and the archive scoring live in pure modules; the HTML export needs DOMParser,
 * so it is read here.
 */
import { gunzipSync, unzipSync } from "fflate";
import { endingOf } from "@/lib/file-kind";
import { pickHistoryFile, type ArchiveFile } from "./archive";
import { parseHtmlDate } from "./dates";
import { AD_MARKER, UNKNOWN_CHANNEL, countsAsView, htmlPieces, readItems, takeoutItems, titleWithoutLink, type ParsedHistory, type WatchEntry } from "./history";
import { inTurns, piecesOf, type OnProgress } from "./turns";

const MAX_ARCHIVE_BYTES = 300 * 1024 * 1024;
const TAR_BLOCK = 512;
/** How much of the work is over once the file is out of its archive, and once its JSON is parsed. */
const UNPACKED = 0.1;
const PARSED = 0.4;
const HTML_DATE_HELP =
  "HTML dates are read when they name the month in English or Portuguese. For any other date, export again with history set to JSON.";
const textDecoder = new TextDecoder("utf-8");

export type ReadHistory = { entries: WatchEntry[]; note: string | null };

function readTarString(bytes: Uint8Array, start: number, length: number) {
  const slice = bytes.slice(start, start + length);
  const end = slice.indexOf(0);
  return textDecoder.decode(end >= 0 ? slice.slice(0, end) : slice).trim();
}

function readTarEntries(bytes: Uint8Array): ArchiveFile[] {
  const entries: ArchiveFile[] = [];
  let offset = 0;

  while (offset + TAR_BLOCK <= bytes.length) {
    const header = bytes.slice(offset, offset + TAR_BLOCK);
    if (header.every((byte) => byte === 0)) break;

    const path = readTarString(header, 0, 100);
    const prefix = readTarString(header, 345, 155);
    const size = parseInt(readTarString(header, 124, 12) || "0", 8);
    const typeFlag = String.fromCharCode(header[156] || 0);
    const dataStart = offset + TAR_BLOCK;

    if (path && typeFlag !== "5" && size > 0) {
      entries.push({ path: prefix ? `${prefix}/${path}` : path, bytes: bytes.slice(dataStart, dataStart + size) });
    }
    offset = dataStart + Math.ceil(size / TAR_BLOCK) * TAR_BLOCK;
  }
  return entries;
}

function unpack(open: () => ArchiveFile[]): ArchiveFile[] {
  try {
    return open();
  } catch {
    throw new Error("This archive could not be opened. The download may have stopped halfway: get it from Google again.");
  }
}

type HistoryFile = { isJson: boolean; text: string };

const inArchive = ({ name, text }: { name: string; text: string }): HistoryFile => ({ isJson: /\.json$/i.test(name), text });

export async function historyFileIn(file: File): Promise<HistoryFile> {
  const ending = endingOf(file);
  if (ending === "json" || ending === "html" || ending === "htm") return { isJson: ending === "json", text: await file.text() };

  if (file.size > MAX_ARCHIVE_BYTES) {
    throw new Error("This archive is too large for a browser tab. Try exporting only YouTube watch history.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ending === "zip") {
    return inArchive(pickHistoryFile(unpack(() => Object.entries(unzipSync(bytes)).map(([path, fileBytes]) => ({ path, bytes: fileBytes })))));
  }
  if (ending === "tgz" || ending === "tar.gz") return inArchive(pickHistoryFile(unpack(() => readTarEntries(gunzipSync(bytes)))));
  throw new Error("Use a Google Takeout .zip, .tgz, watch-history.json, or watch-history.html file.");
}

/** The date is the last piece of loose text in the cell with a four-digit year in it. */
function dateLineOf(cell: Element): string {
  let line = "";
  cell.childNodes.forEach((node) => {
    const value = node.textContent?.trim() || "";
    if (node.nodeType === Node.TEXT_NODE && /\d{4}/.test(value)) line = value;
  });
  return line;
}

function readHtmlPiece(html: string): ParsedHistory {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const entries: WatchEntry[] = [];
  let undated = 0;

  doc.querySelectorAll(".content-cell").forEach((cell) => {
    const cellText = cell.textContent?.trim() || "";
    const links = Array.from(cell.querySelectorAll("a"));
    if (!countsAsView(cellText, links[0]?.getAttribute("href") || "")) return;
    // The HTML export writes the ad marker in the entry's caption cell, a
    // sibling of this one inside the same .outer-cell.
    if (cell.closest(".outer-cell")?.textContent?.includes(AD_MARKER)) return;

    const videoLink = links.find((link) => link.href.includes("watch?v=")) || links[0];
    const channelLink =
      links.find((link) => /\/(channel|user|@)/.test(link.getAttribute("href") || "")) ||
      links.find((link) => link !== videoLink);
    const dateText = dateLineOf(cell);
    const time = parseHtmlDate(dateText);
    if (!time) {
      undated += 1;
      return;
    }
    entries.push({
      title: videoLink?.textContent?.trim() || titleWithoutLink(cellText, dateText) || "Unknown video",
      channel: channelLink?.textContent?.trim() || UNKNOWN_CHANNEL,
      url: videoLink?.getAttribute("href") || undefined,
      time,
    });
  });
  return { entries, undated };
}

/** Reads the history piece by piece: in one go, 50 MB of HTML froze a slow phone for 13 seconds. */
async function readPieces<T>(pieces: readonly T[], read: (piece: T) => ParsedHistory, onProgress: OnProgress): Promise<ParsedHistory> {
  const entries: WatchEntry[] = [];
  let undated = 0;
  await inTurns(pieces, (piece) => {
    const found = read(piece);
    for (const entry of found.entries) entries.push(entry);
    undated += found.undated;
  }, onProgress);
  return { entries, undated };
}

function itemsIn(text: string) {
  try {
    return takeoutItems(text);
  } catch {
    throw new Error("This JSON file is damaged or was cut short. Download it from Google again.");
  }
}

/** The part of the work from one share to another, reported as a share of the whole. */
const between = (from: number, to: number, onProgress: OnProgress): OnProgress => (share) => onProgress(from + (to - from) * share);

async function readText(text: string, isJson: boolean, onProgress: OnProgress): Promise<ParsedHistory> {
  onProgress(UNPACKED);
  if (!isJson) return readPieces(htmlPieces(text), readHtmlPiece, between(UNPACKED, 1, onProgress));
  const pieces = piecesOf(itemsIn(text));
  return readPieces(pieces, readItems, between(PARSED, 1, onProgress));
}

function noneDatedMessage(undated: number) {
  return undated === 1
    ? "This file holds 1 watch entry, but its date could not be read."
    : `This file holds ${undated.toLocaleString("en-US")} watch entries, but none of their dates could be read.`;
}

function undatedMessage(undated: number) {
  return undated === 1
    ? "1 entry was skipped because its date could not be read, so no count here includes it."
    : `${undated.toLocaleString("en-US")} entries were skipped because their dates could not be read, so no count here includes them.`;
}

export async function readHistory(file: File, onProgress: OnProgress = () => {}): Promise<ReadHistory> {
  const { isJson, text } = await historyFileIn(file);
  const { entries, undated } = await readText(text, isJson, onProgress);
  const withHelp = (message: string) => (isJson ? message : `${message} ${HTML_DATE_HELP}`);

  if (entries.length === 0) {
    throw new Error(
      undated > 0
        ? withHelp(noneDatedMessage(undated))
        : "No watch entries were found. Make sure the file contains YouTube watch history.",
    );
  }
  entries.sort((a, b) => a.time.getTime() - b.time.getTime());
  return { entries, note: undated > 0 ? withHelp(undatedMessage(undated)) : null };
}
