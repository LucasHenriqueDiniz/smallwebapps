/**
 * The picture of a video and of a channel, wherever the report shows one: the
 * real one when YouTube may be asked, and the house drawing until then and for
 * whatever has none.
 *
 * Takeout has no pictures of channels, and asking for one takes a Google key or
 * a server that would see who the visitor watches. So a channel wears the cover
 * of the video opened most from it, except in the example, whose channels are
 * known beforehand.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { ChannelStats } from "../../channels";
import { coverAddress, useCover, videoId } from "../../covers";
import type { WatchEntry } from "../../history";
import { HouseCover, HouseFace } from "./house";

export type Video = Pick<WatchEntry, "title" | "channel" | "url">;

export type Pictures = {
  /** Whether YouTube may be asked for pictures. */
  real: boolean;
  /** The addresses of what can stand for the channel, best first. */
  facesOf: (channel: string) => string[];
};

export const PicturesContext = createContext<Pictures>({ real: false, facesOf: () => [] });

/** The address of the picture a channel gave itself, or null when nobody here knows it. */
export type PictureOf = (channel: string) => string | null;

const SeenContext = createContext(true);
const NEAR = "300px";

const NONE: string[] = [];
const FACE_CANDIDATES = 3;

/**
 * Whole-file ranking in, addresses of pictures out, worked out once per channel
 * asked about. `pictureOf` knows the channel's own picture, where anything does.
 */
export function facesByChannel(channels: readonly ChannelStats[], pictureOf: PictureOf = () => null): (channel: string) => string[] {
  const stats = new Map(channels.map((item) => [item.channel, item]));
  const known = new Map<string, string[]>();
  return (channel) => {
    const kept = known.get(channel);
    if (kept) return kept;
    const counts = new Map<string, number>();
    for (const { entry } of stats.get(channel)?.views ?? []) {
      const id = videoId(entry.url);
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const covers = [...counts].sort((a, b) => b[1] - a[1]).slice(0, FACE_CANDIDATES).map(([id]) => coverAddress(id));
    const own = pictureOf(channel);
    const faces = own ? [own, ...covers] : covers;
    known.set(channel, faces);
    return faces;
  };
}

function useYouTubePicture(addresses: string[]): string | null {
  const { real } = useContext(PicturesContext);
  const seen = useContext(SeenContext);
  return useCover(real && seen ? addresses : NONE);
}

/** A cover in a box of 320 by 180, for use inside an <svg>. */
export function CoverDrawing({ video }: { video: Video }) {
  const id = videoId(video.url);
  const url = useYouTubePicture(id ? [coverAddress(id)] : NONE);
  if (url) return <image href={url} width="320" height="180" preserveAspectRatio="xMidYMid slice" />;
  return <HouseCover channel={video.channel} title={video.title} />;
}

/** A channel in a box of 100 by 100, for use inside an <svg>. */
export function FaceDrawing({ channel }: { channel: string }) {
  const { real, facesOf } = useContext(PicturesContext);
  const url = useYouTubePicture(real ? facesOf(channel) : NONE);
  if (url) return <image href={url} width="100" height="100" preserveAspectRatio="xMidYMid slice" />;
  return <HouseFace channel={channel} />;
}

/** Holds back the pictures inside it until it is close to the screen. */
export function Seen({ className, children }: { className?: string; children: ReactNode }) {
  const { real } = useContext(PicturesContext);
  const box = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!real || seen || !box.current) return;
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: NEAR });
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, [real, seen]);
  return <span className={className} ref={box}><SeenContext.Provider value={seen}>{children}</SeenContext.Provider></span>;
}

export const Cover = ({ video }: { video: Video }) => (
  <Seen className="tt-cover"><svg viewBox="0 0 320 180" aria-hidden="true"><CoverDrawing video={video} /></svg></Seen>
);

export const Face = ({ channel }: { channel: string }) => (
  <Seen className="tt-face"><svg viewBox="0 0 100 100" aria-hidden="true"><FaceDrawing channel={channel} /></svg></Seen>
);
