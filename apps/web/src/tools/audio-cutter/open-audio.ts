/** Opens a sound file and says what it holds. The library is fetched on the first one. */
import type { InputAudioTrack } from "mediabunny";
import { slackOf } from "./lead";

export type Trouble = "not-loaded" | "not-audio" | "unknown-codec" | "apple-lossless" | "packed-wav" | "damaged" | "unreadable";
export class AudioTrouble extends Error {
  constructor(readonly trouble: Trouble) {
    super(trouble);
  }
}

export const load = () => import("mediabunny").catch(() => { throw new AudioTrouble("not-loaded"); });

/** Sound that is not compressed: it can be cut at any sample. */
export const isPcm = (codec: string) => codec.startsWith("pcm") || codec === "ulaw" || codec === "alaw";

/** `slack` is the most a cut can miss a mark by. */
export type AudioInfo = { seconds: number; codec: string; slack: number; title: string; artist: string };

/** The kinds of file a piece can be written back into. */
const CONTAINERS = ["MP3", "ADTS", "WAVE", "FLAC", "Ogg", "MP4", "QuickTime File Format", "WebM", "Matroska"];
/** Packets looked at for the longest one. */
const SAMPLED = 100;

export function troubleOf(reason: unknown): Trouble {
  if (reason instanceof AudioTrouble) return reason.trouble;
  // The library says this of a WAV with ADPCM or another compression inside.
  if (reason instanceof Error && reason.message.startsWith("Unsupported WAVE codec")) return "packed-wav";
  // A file that is only in the cloud, or on a card that was pulled out.
  const isOutOfReach = reason instanceof DOMException && ["NotReadableError", "NotFoundError"].includes(reason.name);
  return isOutOfReach ? "unreadable" : "damaged";
}

async function longestPacket(track: InputAudioTrack): Promise<number> {
  const { EncodedPacketSink } = await load();
  let [longest, count] = [0, 0];
  for await (const packet of new EncodedPacketSink(track).packets(undefined, undefined, { metadataOnly: true })) {
    longest = Math.max(longest, packet.duration);
    if (++count === SAMPLED) break;
  }
  return longest;
}

export async function readAudio(file: File): Promise<AudioInfo> {
  const { ALL_FORMATS, BlobSource, Input } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead())) throw new AudioTrouble("not-audio");
    const container = (await input.getFormat()).name;
    const track = await input.getPrimaryAudioTrack();
    if (!track || !CONTAINERS.includes(container)) throw new AudioTrouble("not-audio");
    const codec = await track.getCodec();
    // "alac" in an MP4, "A_ALAC" in an MKV.
    if (!codec) throw new AudioTrouble(/alac/i.test(String(await track.getInternalCodecId())) ? "apple-lossless" : "unknown-codec");
    const seconds = await input.computeDuration();
    if (!(seconds > 0.1)) throw new AudioTrouble("damaged");
    const slack = slackOf(codec, container, await longestPacket(track));
    const { title = "", artist = "" } = await input.getMetadataTags();
    return { seconds, codec, slack, title, artist };
  } catch (reason) {
    throw new AudioTrouble(troubleOf(reason));
  } finally {
    input.dispose();
  }
}
