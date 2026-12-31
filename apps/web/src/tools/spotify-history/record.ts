/**
 * One line of a listening history, from either of the two exports, cut down to
 * what the report uses. Address, country, user name and device never leave here.
 */
export type Kind = "song" | "episode" | "audiobook" | "video" | "unnamed";

export type Play = {
  /** When it ended, in milliseconds since 1970. */
  end: number;
  ms: number;
  kind: Kind;
  title: string;
  /** The artist, the show or the book. */
  by: string;
  album: string;
  isPrivate: boolean;
  /** Skipped before it had played long enough to count. */
  isSkip: boolean;
  isExtended: boolean;
};

/** Spotify's own rule: a stream is counted from 30 seconds of play. */
export const COUNTS_MS = 30_000;

type Raw = Record<string, unknown>;

const text = (value: unknown) => (typeof value === "string" ? value.normalize("NFC") : "");

const isRaw = (value: unknown): value is Raw => typeof value === "object" && value !== null;

export type Shape = "extended" | "account";

/** Which export an array comes from, or null when it is some other list. */
export function shapeOf(data: unknown): Shape | null {
  if (!Array.isArray(data)) return null;
  const first: unknown = data.find(isRaw);
  if (!isRaw(first)) return null;
  if ("ts" in first && "ms_played" in first) return "extended";
  return "endTime" in first && "msPlayed" in first ? "account" : null;
}

type What = Pick<Play, "kind" | "title" | "by" | "album">;

const UNNAMED: What = { kind: "unnamed", title: "", by: "", album: "" };

function extendedWhat(raw: Raw): What {
  const track = text(raw.master_metadata_track_name);
  if (track) return { kind: "song", title: track, by: text(raw.master_metadata_album_artist_name), album: text(raw.master_metadata_album_album_name) };
  const episode = text(raw.episode_name);
  if (episode) return { kind: "episode", title: episode, by: text(raw.episode_show_name), album: "" };
  const book = text(raw.audiobook_title);
  return book ? { kind: "audiobook", title: text(raw.audiobook_chapter_title) || book, by: book, album: "" } : UNNAMED;
}

/** The short export writes these words where it has no name. */
const known = (value: string) => (value === "Unknown Track" || value === "Unknown Artist" ? "" : value);

function accountWhat(raw: Raw): What {
  const track = known(text(raw.trackName));
  if (track) return { kind: "song", title: track, by: known(text(raw.artistName)), album: "" };
  const episode = text(raw.episodeName);
  return episode ? { kind: "episode", title: episode, by: text(raw.podcastName), album: "" } : UNNAMED;
}

/** "2024-03-02 18:05", which is UTC without saying so. */
const accountTime = (value: unknown) => Date.parse(`${text(value).replace(" ", "T")}Z`);

/** Null for a line with no readable time or length. */
export function readPlay(raw: unknown, shape: Shape, isVideo: boolean): Play | null {
  if (!isRaw(raw)) return null;
  const isExtended = shape === "extended";
  const end = isExtended ? Date.parse(text(raw.ts)) : accountTime(raw.endTime);
  const ms = Number(isExtended ? raw.ms_played : raw.msPlayed);
  if (!Number.isFinite(end) || !Number.isFinite(ms) || ms < 0) return null;
  const what = isExtended ? extendedWhat(raw) : accountWhat(raw);
  return {
    ...what,
    kind: isVideo ? "video" : what.kind,
    end,
    ms,
    isPrivate: raw.incognito_mode === true,
    isSkip: ms < COUNTS_MS && (raw.reason_end === "fwdbtn" || raw.skipped === true),
    isExtended,
  };
}
