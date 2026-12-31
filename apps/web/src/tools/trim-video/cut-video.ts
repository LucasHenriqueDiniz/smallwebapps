/** Writes the marked piece of a video: by copying what is there, or, on request, by writing the picture again. */
import type { Conversion, EncodedPacketSink, OutputFormat } from "mediabunny";
import { blobWriter } from "@/lib/blob-writer";
import type { Piece } from "@/components/tools/piece/piece";
import { containerFor, TYPES, trimmedName, type Container } from "./container";
import { keyTime, load, VideoTrouble } from "./open-video";

export type CutResult = { file: File; seconds: number; /** What could not come along. */ leftOut: ("picture" | "sound")[] };
type Options = { isExact?: boolean; signal?: AbortSignal; onProgress?: (share: number) => void };

/** A mark this close to the end of the file means "to the end". */
const AT_THE_END = 0.05;
/** More than the original had, so writing it again does not wear it down. H.264 needs more than HEVC did. */
const HEADROOM = 1.5;
/** No frame is stored further than this from its turn on the screen: H.264 and HEVC stop at 16. */
const REORDER = 16;

async function formatOf(container: Container): Promise<OutputFormat> {
  const m = await load();
  // The index goes at the end: putting it first would mean holding the whole file in memory.
  const formats = { mp4: () => new m.Mp4OutputFormat({ fastStart: false }), mov: () => new m.MovOutputFormat({ fastStart: false }), webm: () => new m.WebMOutputFormat(), mkv: () => new m.MkvOutputFormat() };
  return formats[container]();
}

/**
 * Where a copy has to stop to hold every frame shown before the mark. A frame can be built on a later one,
 * which is stored ahead of it, and the library stops at the first stored frame that is past the end.
 */
async function copyEnd(sink: EncodedPacketSink, mark: number): Promise<number> {
  const from = (await sink.getKeyPacket(mark, { verifyKeyPackets: true })) ?? (await sink.getFirstPacket());
  if (!from) return mark;
  let [furthest, needed, past] = [from, from, 0];
  for await (const packet of sink.packets(from, undefined, { metadataOnly: true })) {
    if (packet.timestamp > furthest.timestamp) furthest = packet;
    if (packet.timestamp < mark) [needed, past] = [furthest, 0];
    else if (++past > REORDER) break;
  }
  // The last block of a WebM may not say how long it stays.
  return needed.timestamp < mark ? mark : needed.timestamp + (needed.duration || 0.001);
}

/** Null when it was stopped. */
export async function cutVideo(file: File, piece: Piece, { isExact = false, signal, onProgress }: Options = {}): Promise<CutResult | null> {
  const { ALL_FORMATS, BlobSource, Conversion, EncodedPacketSink, Input, Output, Quality, StreamTarget } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const video = await input.getPrimaryVideoTrack();
    const container = containerFor(file.name, (await input.getFormat()).name);
    if (!video || !container) throw new VideoTrouble("not-a-video");
    // A copy can only begin on a key frame. Asked for from that very frame, nothing has to be hidden from the player.
    const start = isExact ? piece.start : await keyTime(new EncodedPacketSink(video), piece.start);
    const seconds = await input.computeDuration();
    const isToTheEnd = piece.end >= seconds - AT_THE_END;
    const end = isToTheEnd ? undefined : isExact ? piece.end : await copyEnd(new EncodedPacketSink(video), piece.end);

    const written = blobWriter();
    const output = new Output({ format: await formatOf(container), target: new StreamTarget(written.writable, { chunked: true, chunkSize: 2 ** 22 }) });
    const conversion = await Conversion.init({
      input,
      output,
      trim: { start, end },
      ...(isExact && { video: { forceTranscode: true, quality: new Quality({ bitrate: Math.round(((file.size * 8) / seconds) * HEADROOM) }) } }),
      // "shrink": nothing from before the start goes into the file, not even hidden sound a player would skip.
      // The library's "expand" also reaches back for the sound, which a WebM plays before its picture begins.
      copy: { mode: isExact ? "preferred" : "forced", boundaryPolicy: "shrink", shiftTolerance: isExact ? 0 : Infinity },
      // The place and the phone it was filmed with stay behind. Which way up it was held is kept.
      tags: {},
      showWarnings: false,
    });
    if (!conversion.isValid || !conversion.utilizedTracks.some((track) => track.isVideoTrack())) throw new VideoTrouble("damaged");
    if (!(await run(conversion, signal, onProgress))) return null;

    const made = written.file(trimmedName(file.name, container), TYPES[container]);
    const leftOut = conversion.discardedTracks.map(({ track }) => (track.isVideoTrack() ? "picture" as const : "sound" as const));
    return { file: made, seconds: await lengthOf(made), leftOut };
  } finally {
    input.dispose();
  }
}

/** False when it was stopped. */
async function run(conversion: Conversion, signal?: AbortSignal, onProgress?: (share: number) => void): Promise<boolean> {
  if (onProgress) conversion.onProgress = onProgress;
  const stop = () => void conversion.cancel();
  if (signal?.aborted) return false;
  signal?.addEventListener("abort", stop, { once: true });
  try {
    await conversion.execute();
  } catch (reason) {
    if (signal?.aborted) return false;
    throw reason;
  } finally {
    signal?.removeEventListener("abort", stop);
  }
  return !signal?.aborted;
}

async function lengthOf(file: File): Promise<number> {
  const { ALL_FORMATS, BlobSource, Input } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    return await input.computeDuration();
  } finally {
    input.dispose();
  }
}
