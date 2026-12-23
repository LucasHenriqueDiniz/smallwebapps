/**
 * From the file a visitor hands over to its watch entries, in the browser tab.
 *
 * Takes what Takeout sends (.zip, .tgz) or the history file on its own. The JSON
 * and the archive scoring live in pure modules; the HTML export needs DOMParser,
 * so it is read here.
 */
import { gunzipSync, unzipSync } from "fflate";
import { pickHistoryFile, type ArchiveFile } from "./archive";
import { parseHtmlDate } from "./dates";
import { AD_MARKER, UNKNOWN_CHANNEL, countsAsView, parseJsonHistory, titleWithoutLink, type ParsedHistory, type WatchEntry } from "./history";

const MAX_ARCHIVE_BYTES = 300 * 1024 * 1024;
const TAR_BLOCK = 512;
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

async function historyFileIn(file: File): Promise<{ name: string; text: string }> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".json") || name.endsWith(".html")) return { name: file.name, text: await file.text() };

  if (file.size > MAX_ARCHIVE_BYTES) {
    throw new Error("This archive is too large for a browser tab. Try exporting only YouTube watch history.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (name.endsWith(".zip")) {
    return pickHistoryFile(Object.entries(unzipSync(bytes)).map(([path, fileBytes]) => ({ path, bytes: fileBytes })));
  }
  if (name.endsWith(".tgz") || name.endsWith(".tar.gz")) return pickHistoryFile(readTarEntries(gunzipSync(bytes)));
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

function parseHtmlHistory(text: string): ParsedHistory {
  const doc = new DOMParser().parseFromString(text, "text/html");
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

export async function readHistory(file: File): Promise<ReadHistory> {
  const { name, text } = await historyFileIn(file);
  const isJson = name.toLowerCase().endsWith(".json");
  const { entries, undated } = isJson ? parseJsonHistory(text) : parseHtmlHistory(text);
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
