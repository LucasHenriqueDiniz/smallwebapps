/** For the tests: files shaped like the ones Spotify sends, written here line by line. Every name is made up. */
import { strToU8, zipSync } from "fflate";

export const extended = (ts: string, track: string | null, artist: string | null, ms: number, more: Record<string, unknown> = {}) => ({
  ts, username: "someone-private", platform: "android", ms_played: ms, conn_country: "ZZ", ip_addr: "203.0.113.7", user_agent_decrypted: "agent",
  master_metadata_track_name: track, master_metadata_album_artist_name: artist, master_metadata_album_album_name: track && `${artist} LP`,
  spotify_track_uri: null, episode_name: null, episode_show_name: null, spotify_episode_uri: null,
  reason_start: "trackdone", reason_end: "trackdone", shuffle: false, skipped: false, offline: false, offline_timestamp: null, incognito_mode: false,
  ...more,
});

export const account = (endTime: string, trackName: string, artistName: string, msPlayed: number) => ({ endTime, artistName, trackName, msPlayed });

export const json = (name: string, records: unknown) => new File([JSON.stringify(records)], name, { type: "application/json" });

export function zip(name: string, files: Record<string, unknown>): File {
  const entries = Object.fromEntries(Object.entries(files).map(([path, data]) => [path, strToU8(typeof data === "string" ? data : JSON.stringify(data))]));
  return new File([zipSync(entries) as BlobPart], name, { type: "application/zip" });
}
