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
/** Enough of a file to hold its first line. */
const HEAD = 4_000;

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

/** A cut file cannot be parsed, but its first line still says what it was. */
const beginsAsHistory = (text: string) => {
  const head = text.slice(0, HEAD);
  return (head.includes('"ts"') && head.includes('"ms_played"')) || (head.includes('"endTime"') && head.includes('"msPlayed"'));
};

type Trouble = "broken" | "empty";

/** The plays of one file, null when it is some other JSON, or what is wrong with it. */
async function playsIn(source: Source): Promise<Play[] | Trouble | null> {
  // A read-me picked up with the rest is not a history that is missing.
  const isExpected = (source.isLoose && /\.json$/i.test(source.name)) || HISTORY_NAME.test(source.name);
  if (source.size === 0) return isExpected ? "empty" : null;
  let text = "";
  let data: unknown;
  try {
    text = await (await source.read()).text();
    data = JSON.parse(text);
  } catch (error) {
    if (error instanceof ZipError) throw error;
    return isExpected || beginsAsHistory(text) ? "broken" : null;
  }
  const shape = shapeOf(data);
  if (!shape) return null;
  const isVideo = VIDEO_NAME.test(source.name);
  return (data as unknown[]).flatMap((raw) => readPlay(raw, shape, isVideo) ?? []);
}

type Troubles = Record<Trouble, string[]>;

const listed = (names: string[]) => (names.length > 3 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more` : names.join(", "));
const are = (names: string[]) => `${listed(names)} ${names.length === 1 ? "is" : "are"}`;

function noteAbout({ broken, empty }: Troubles): string {
  const lines = [broken.length > 0 && `Could not read ${listed(broken)}.`, empty.length > 0 && `${are(empty)} empty.`].filter(Boolean);
  if (lines.length === 0) return "";
  return `${lines.join(" ")} What should be in ${broken.length + empty.length === 1 ? "it" : "them"} is missing from this report.`;
}

function nothingIn({ broken, empty }: Troubles): NoHistory {
  if (broken.length > 0) return new NoHistory(`${are(broken)} cut short or not JSON. Download your data from Spotify again.`);
  if (empty.length > 0) return new NoHistory(`${are(empty)} empty. Download your data from Spotify again.`);
  return new NoHistory("There is no listening history here. Drop the zip Spotify sent you, or the files in it named StreamingHistory or Streaming_History.");
}

/** `onShare` hears how much is done, from 0 to 1. Rejects with a NoHistory or a ZipError. */
export async function readFiles(files: readonly File[], onShare: (share: number) => void): Promise<Opened> {
  const sources = await sourcesOf(files);
  const total = sources.reduce((sum, { size }) => sum + size, 0);
  const perFile: Play[][] = [];
  const troubles: Troubles = { broken: [], empty: [] };
  let read = 0;
  for (const source of sources) {
    const plays = await playsIn(source);
    if (typeof plays === "string") troubles[plays].push(source.name);
    else if (plays && plays.length > 0) perFile.push(plays);
    read += source.size;
    // Files with nothing in them weigh nothing, all together.
    onShare((total > 0 ? read / total : 1) * (1 - PUTTING_TOGETHER));
  }
  if (perFile.length === 0) throw nothingIn(troubles);
  return { history: buildHistory(mergePlays(perFile)), note: noteAbout(troubles) };
}
