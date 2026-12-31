/** How far ahead of the mark a copy begins, and so how far from the marks a cut can land. */
import { isPcm } from "./open-audio";

/** Packets taken before the mark, so the decoder has what it needs by the time it gets there. */
const PACKETS_BEFORE: Record<string, number> = { mp3: 2, aac: 1, vorbis: 1 };
/** Opus takes 80 ms to settle. */
const OPUS_SETTLES = 0.08;

export const leadOf = (codec: string, packet: number) => (codec === "opus" ? OPUS_SETTLES : (PACKETS_BEFORE[codec] ?? 0) * packet);

/** The most a cut can miss a mark by, in seconds, for packets this long. */
export function slackOf(codec: string, container: string, packet: number): number {
  if (isPcm(codec)) return 0;
  // An MP4 and an Ogg Opus can tell the player to begin right on the mark. The end still falls after a packet.
  const isToldWhereToBegin = container === "MP4" || container === "QuickTime File Format" || (container === "Ogg" && codec === "opus");
  return isToldWhereToBegin ? packet : leadOf(codec, packet) + packet;
}
