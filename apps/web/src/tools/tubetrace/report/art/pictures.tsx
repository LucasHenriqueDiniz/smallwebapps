/**
 * The picture of a video and of a channel, wherever the report shows one: the
 * real cover when the visitor turned covers on, the invented one in the
 * example, and the house drawing for everything else.
 *
 * Takeout has no pictures of channels, and asking for one takes a Google key or
 * a server that would see who the visitor watches. So a channel wears the cover
 * of the video opened most from it.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { ChannelStats } from "../../channels";
import { useCover, videoId } from "../../covers";
import type { WatchEntry } from "../../history";
import { HouseCover, HouseFace } from "./house";

export type Video = Pick<WatchEntry, "title" | "channel" | "url">;

/** Drawings for channels that do not exist. Null for a name it does not know. */
export type SampleArt = { cover: (video: Video) => ReactNode; face: (channel: string) => ReactNode };

export type Pictures = {
  source: "house" | "youtube" | "sample";
  art?: SampleArt;
  /** The videos whose cover can stand for the channel, best first. */
  videosOf: (channel: string) => string[];
};

export const PicturesContext = createContext<Pictures>({ source: "house", videosOf: () => [] });

const SeenContext = createContext(true);
const NEAR = "300px";

const NONE: string[] = [];
const FACE_CANDIDATES = 3;

/** Whole-file ranking in, picture candidates out, worked out once per channel asked about. */
export function videosByChannel(channels: readonly ChannelStats[]): (channel: string) => string[] {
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
    const ids = [...counts].sort((a, b) => b[1] - a[1]).slice(0, FACE_CANDIDATES).map(([id]) => id);
    known.set(channel, ids);
    return ids;
  };
}

function useYouTubeCover(ids: string[]): string | null {
  const { source } = useContext(PicturesContext);
  const seen = useContext(SeenContext);
  return useCover(source === "youtube" && seen ? ids : NONE);
}

/** A cover in a box of 320 by 180, for use inside an <svg>. */
export function CoverDrawing({ video }: { video: Video }) {
  const { source, art } = useContext(PicturesContext);
  const id = videoId(video.url);
  const url = useYouTubeCover(id ? [id] : NONE);
  if (url) return <image href={url} width="320" height="180" preserveAspectRatio="xMidYMid slice" />;
  return <>{(source === "sample" && art?.cover(video)) || <HouseCover channel={video.channel} title={video.title} />}</>;
}

/** A channel in a box of 100 by 100, for use inside an <svg>. */
export function FaceDrawing({ channel }: { channel: string }) {
  const { source, art, videosOf } = useContext(PicturesContext);
  const url = useYouTubeCover(source === "youtube" ? videosOf(channel) : NONE);
  if (url) return <image href={url} width="100" height="100" preserveAspectRatio="xMidYMid slice" />;
  return <>{(source === "sample" && art?.face(channel)) || <HouseFace channel={channel} />}</>;
}

/** Holds back the covers inside it until it is close to the screen. */
export function Seen({ className, children }: { className?: string; children: ReactNode }) {
  const { source } = useContext(PicturesContext);
  const box = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (source !== "youtube" || seen || !box.current) return;
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: NEAR });
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, [source, seen]);
  return <span className={className} ref={box}><SeenContext.Provider value={seen}>{children}</SeenContext.Provider></span>;
}

export const Cover = ({ video }: { video: Video }) => (
  <Seen className="tt-cover"><svg viewBox="0 0 320 180" aria-hidden="true"><CoverDrawing video={video} /></svg></Seen>
);

export const Face = ({ channel }: { channel: string }) => (
  <Seen className="tt-face"><svg viewBox="0 0 100 100" aria-hidden="true"><FaceDrawing channel={channel} /></svg></Seen>
);
