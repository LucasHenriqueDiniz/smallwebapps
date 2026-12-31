/**
 * Finds the listening history in what was dropped: Spotify's zips, or the .json
 * files taken out of them. One file at a time, so ten years never sit in memory
 * as text all at once.
 */
import { nameOf, openZip, ZipError } from "../../lib/zip-file";
import { buildHistory, type History } from "./history";
import { mergePlays } from "./merge";
import { readPlay, shapeOf, type Play } from "./record";

export type Opened = { history: History; note: string };

/** Something to tell the visitor about their files. */
export class NoHistory extends Error {}

type Source = { name: string; size: number; isLoose: boolean; read: () => Promise<Blob> };

const HISTORY_NAME = /^(Streaming_?History|endsong).*\.json$/i;
const VIDEO_NAME = /video/i;
/** How much of the work is left once every file has been read. */
const PUTTING_TOGETHER = 0.1;

const isZip = ({ name, type }: File) => /\.zip$/i.test(name) || /zip/.test(type);

async function sourcesOf(files: readonly File[]): Promise<Source[]> {
  const sources: Source[] = [];
  for (const file of files) {
    if (!isZip(file)) {
      sources.push({ name: file.name, size: file.size, isLoose: true, read: async () => file });
      continue;
    }
    for (const { path, size, read } of await openZip(file)) {
      if (/\.json$/i.test(path) && !path.startsWith("__MACOSX/")) sources.push({ name: nameOf(path), size, isLoose: false, read });
    }
  }
  return sources;
}

/** The plays of one file, null when it is some other JSON, or "broken". */
async function playsIn(source: Source): Promise<Play[] | "broken" | null> {
  let data: unknown;
  try {
    data = JSON.parse(await (await source.read()).text());
  } catch (error) {
    if (error instanceof ZipError) throw error;
    // A read-me picked up with the rest is not a history that is missing.
    return (source.isLoose && /\.json$/i.test(source.name)) || HISTORY_NAME.test(source.name) ? "broken" : null;
  }
  const shape = shapeOf(data);
  if (!shape) return null;
  const isVideo = VIDEO_NAME.test(source.name);
  return (data as unknown[]).flatMap((raw) => readPlay(raw, shape, isVideo) ?? []);
}

const listed = (names: string[]) => (names.length > 3 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more` : names.join(", "));

function noteAbout(broken: string[]): string {
  if (broken.length === 0) return "";
  return `Could not read ${listed(broken)}. What was in ${broken.length === 1 ? "it" : "them"} is missing from this report.`;
}

function nothingIn(broken: string[]): NoHistory {
  if (broken.length > 0) return new NoHistory(`${listed(broken)} is cut short or is not JSON. Download your data from Spotify again.`);
  return new NoHistory("There is no listening history here. Drop the zip Spotify sent you, or the files in it named StreamingHistory or Streaming_History.");
}

/** `onShare` hears how much is done, from 0 to 1. Rejects with a NoHistory or a ZipError. */
export async function readFiles(files: readonly File[], onShare: (share: number) => void): Promise<Opened> {
  const sources = await sourcesOf(files);
  const total = sources.reduce((sum, { size }) => sum + size, 0);
  const perFile: Play[][] = [];
  const broken: string[] = [];
  let read = 0;
  for (const source of sources) {
    const plays = await playsIn(source);
    if (plays === "broken") broken.push(source.name);
    else if (plays && plays.length > 0) perFile.push(plays);
    read += source.size;
    onShare((read / total) * (1 - PUTTING_TOGETHER));
  }
  if (perFile.length === 0) throw nothingIn(broken);
  return { history: buildHistory(mergePlays(perFile)), note: noteAbout(broken) };
}
