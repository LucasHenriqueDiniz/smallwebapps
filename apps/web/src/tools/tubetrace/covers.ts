/**
 * The covers of videos, asked from YouTube's own image server when the visitor
 * turns them on, and never before.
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

function keep(id: string, cover: Cover) {
  covers.set(id, cover);
  for (const listener of listeners) listener();
}

async function ask(id: string) {
  if (covers.has(id)) return;
  covers.set(id, "waiting");
  try {
    const response = await fetch(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`, { referrerPolicy: "no-referrer", credentials: "omit", cache: "no-store" });
    if (!response.ok) return keep(id, "missing");
    const blob = await response.blob();
    keep(id, { url: URL.createObjectURL(blob), blob });
  } catch {
    keep(id, "missing");
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const urlOf = (id: string) => {
  const cover = covers.get(id);
  return typeof cover === "object" ? cover.url : null;
};
/** The first of these videos that still has a cover, or may have one. */
const candidate = (ids: readonly string[]) => ids.find((id) => covers.get(id) !== "missing") ?? "";

/** The cover of the first of these videos that has one, or null while there is none to show. */
export function useCover(ids: readonly string[]): string | null {
  const id = useSyncExternalStore(subscribe, () => candidate(ids), () => "");
  const url = useSyncExternalStore(subscribe, () => urlOf(id), () => null);
  useEffect(() => { if (id) void ask(id); }, [id]);
  return url;
}

/** The picture behind an address made here, to write it into a saved image. */
export function blobOf(url: string): Blob | null {
  for (const cover of covers.values()) if (typeof cover === "object" && cover.url === url) return cover.blob;
  return null;
}

/** Drops every picture. Called when the file is closed. */
export function forgetCovers() {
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
