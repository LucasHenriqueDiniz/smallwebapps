/** Keeps a video open while somebody marks it: how long it is, where it can be cut, and frames to see it by. */
import type { EncodedPacketSink, InputVideoTrack } from "mediabunny";
import { canWriteVideo } from "../compress-video/write-video";
import { containerFor, type Container } from "./container";

export type Trouble = "not-loaded" | "not-a-video" | "old-picture" | "damaged" | "unreadable";
export class VideoTrouble extends Error {
  constructor(readonly trouble: Trouble) {
    super(trouble);
  }
}

export const load = () => import("mediabunny").catch(() => { throw new VideoTrouble("not-loaded"); });

/** Frames looked at to know the rate of the rest. */
const SAMPLED = 300;
/** A key frame further than this before the mark is worth saying, however long one frame stays. */
const WORTH_SAYING = 0.1;

export function troubleOf(reason: unknown): Trouble {
  if (reason instanceof VideoTrouble) return reason.trouble;
  // A file that is only in the cloud, or on a card that was pulled out.
  const isOutOfReach = reason instanceof DOMException && ["NotReadableError", "NotFoundError"].includes(reason.name);
  return isOutOfReach ? "unreadable" : "damaged";
}

export type Video = {
  seconds: number;
  /** How long one frame stays, for telling whether a key frame is on the mark. */
  frame: number;
  container: Container;
  /** Whether this browser can write it again, which is what a cut on any frame takes. */
  canRecode: boolean;
  /** The moment of the key frame a copy from `seconds` would have to begin at. */
  keyBefore: (seconds: number) => Promise<number>;
  /** The decoded picture, or null when this browser cannot read it. */
  track: InputVideoTrack | null;
  close: () => void;
};

/** The last key frame that is not after the mark, or the first of all. */
export async function keyTime(sink: EncodedPacketSink, seconds: number): Promise<number> {
  const options = { verifyKeyPackets: true, metadataOnly: false };
  const packet = (await sink.getKeyPacket(seconds, options)) ?? (await sink.getFirstKeyPacket(options));
  if (!packet) throw new VideoTrouble("damaged");
  return packet.timestamp;
}

export async function openVideo(file: File): Promise<Video> {
  const { ALL_FORMATS, BlobSource, EncodedPacketSink, Input } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead())) throw new VideoTrouble("not-a-video");
    const container = containerFor(file.name, (await input.getFormat()).name);
    const video = await input.getPrimaryVideoTrack();
    if (!video || !container) throw new VideoTrouble("not-a-video");
    // What a copy cannot take has to be said now, not after the marks were set.
    if (!(await video.getCodec())) throw new VideoTrouble("old-picture");
    const seconds = await input.computeDuration();
    if (!(seconds > 0.1)) throw new VideoTrouble("damaged");
    const { averagePacketRate } = await video.computePacketStats(SAMPLED);
    const sink = new EncodedPacketSink(video);
    const canDecode = await video.canDecode().catch(() => false);
    return {
      seconds,
      frame: Math.min(WORTH_SAYING, 1 / averagePacketRate),
      container,
      canRecode: canDecode && canWriteVideo(),
      keyBefore: (mark) => keyTime(sink, mark),
      track: canDecode ? video : null,
      close: () => input.dispose(),
    };
  } catch (reason) {
    input.dispose();
    throw new VideoTrouble(troubleOf(reason));
  }
}
