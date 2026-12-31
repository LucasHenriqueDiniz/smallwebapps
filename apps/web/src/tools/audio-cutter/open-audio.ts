/** Opens a sound file and says what it holds. The library is fetched on the first one. */

export type Trouble = "not-loaded" | "not-audio" | "unknown-codec" | "damaged" | "unreadable";
export class AudioTrouble extends Error {
  constructor(readonly trouble: Trouble) {
    super(trouble);
  }
}

export const load = () => import("mediabunny").catch(() => { throw new AudioTrouble("not-loaded"); });

/** Sound that is not compressed: it can be cut at any sample. */
export const isPcm = (codec: string) => codec.startsWith("pcm") || codec === "ulaw" || codec === "alaw";

export type AudioInfo = { seconds: number; codec: string; title: string; artist: string };

export function troubleOf(reason: unknown): Trouble {
  if (reason instanceof AudioTrouble) return reason.trouble;
  // A file that is only in the cloud, or on a card that was pulled out.
  const isOutOfReach = reason instanceof DOMException && ["NotReadableError", "NotFoundError"].includes(reason.name);
  return isOutOfReach ? "unreadable" : "damaged";
}

export async function readAudio(file: File): Promise<AudioInfo> {
  const { ALL_FORMATS, BlobSource, Input } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead())) throw new AudioTrouble("not-audio");
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new AudioTrouble("not-audio");
    const codec = await track.getCodec();
    if (!codec) throw new AudioTrouble("unknown-codec");
    const seconds = await input.computeDuration();
    if (!(seconds > 0.1)) throw new AudioTrouble("damaged");
    const { title = "", artist = "" } = await input.getMetadataTags();
    return { seconds, codec, title, artist };
  } catch (reason) {
    throw new AudioTrouble(troubleOf(reason));
  } finally {
    input.dispose();
  }
}
