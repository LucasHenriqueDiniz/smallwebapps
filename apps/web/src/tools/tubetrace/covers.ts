/**
 * The pictures of videos and channels, asked from YouTube's own image servers.
 * For a visitor's own file only after they turn them on; for the example, which
 * says nothing about anybody, as they come near the screen.
 *
 * Each is fetched as data rather than put in an <img>: a saved poster can then
 * carry it, a removed video answers 404 instead of a grey picture, and
 * `no-store` keeps them out of the browser's cache on disk. The request says
 * neither which page asked nor who is signed in.
 */
import { useEffect, useSyncExternalStore } from "react";

type Cover = { url: string; blob: Blob } | "waiting" | "missing";

const CHOICE_KEY = "swa-covers";
const VIDEO_ID = /^[\w-]{11}$/;

const covers = new Map<string, Cover>();
const listeners = new Set<() => void>();
/** Ends with the file: a picture still on its way then is not wanted any more. */
let untilClosed = new AbortController();

function keep(address: string, cover: Cover) {
  covers.set(address, cover);
  for (const listener of listeners) listener();
}

/** Where YouTube keeps the cover of a video. */
export const coverAddress = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

async function ask(address: string) {
  if (covers.has(address)) return;
  covers.set(address, "waiting");
  const { signal } = untilClosed;
  try {
    const response = await fetch(address, { signal, referrerPolicy: "no-referrer", credentials: "omit", cache: "no-store" });
    if (!response.ok) return keep(address, "missing");
    const blob = await response.blob();
    keep(address, { url: URL.createObjectURL(blob), blob });
  } catch {
    if (!signal.aborted) keep(address, "missing");
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const urlOf = (address: string) => {
  const cover = covers.get(address);
  return typeof cover === "object" ? cover.url : null;
};
/** The first of these addresses that still has a picture, or may have one. */
const candidate = (addresses: readonly string[]) => addresses.find((address) => covers.get(address) !== "missing") ?? "";

/** The picture at the first of these addresses that has one, or null while there is none to show. */
export function useCover(addresses: readonly string[]): string | null {
  const address = useSyncExternalStore(subscribe, () => candidate(addresses), () => "");
  const url = useSyncExternalStore(subscribe, () => urlOf(address), () => null);
  useEffect(() => { if (address) void ask(address); }, [address]);
  return url;
}

/** The picture behind an address made here, to write it into a saved image. */
export function blobOf(url: string): Blob | null {
  for (const cover of covers.values()) if (typeof cover === "object" && cover.url === url) return cover.blob;
  return null;
}

/** Drops every picture. Called when the file is closed. */
export function forgetCovers() {
  untilClosed.abort();
  untilClosed = new AbortController();
  for (const cover of covers.values()) if (typeof cover === "object") URL.revokeObjectURL(cover.url);
  covers.clear();
}

/** The 11 letters of a video, out of its watch link. */
export function videoId(url: string | undefined): string | null {
  const id = url?.match(/[?&]v=([^&]+)/)?.[1] ?? "";
  return VIDEO_ID.test(id) ? id : null;
}

// Reading and writing throw when the browser blocks site data; the choice then lasts for the page.
export function readChoice(): boolean {
  try { return localStorage.getItem(CHOICE_KEY) === "on"; } catch { return false; }
}
export function keepChoice(on: boolean) {
  try { localStorage.setItem(CHOICE_KEY, on ? "on" : "off"); } catch { /* see above */ }
}
