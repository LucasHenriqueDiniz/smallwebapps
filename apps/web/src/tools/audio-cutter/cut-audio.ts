/**
 * Takes a piece out of a sound file by copying it, in the format it came in.
 * Nothing is encoded again, so a cut can only fall between two packets, except
 * where the format lets the player be told to skip the beginning of the first.
 */
import type { EncodedAudioPacketSource, EncodedPacket, InputAudioTrack, MetadataTags, OutputFormat } from "mediabunny";
import { blobWriter } from "@/lib/blob-writer";
import type { Piece } from "@/components/tools/piece/piece";
import { AudioTrouble, isPcm, load } from "./open-audio";
import { countsSamples, renumber } from "./flac-frames";
import { leadOf } from "./lead";

const OPUS_RATE = 48_000;

type Made = { format: OutputFormat; ending: string; type: string };

async function formatFor(name: string, container: string): Promise<Made> {
  const m = await load();
  const has = (ending: string) => name.toLowerCase().endsWith(`.${ending}`);
  switch (container) {
    case "MP3": return { format: new m.Mp3OutputFormat(), ending: "mp3", type: "audio/mpeg" };
    case "ADTS": return { format: new m.AdtsOutputFormat(), ending: "aac", type: "audio/aac" };
    case "WAVE": return { format: new m.WavOutputFormat(), ending: "wav", type: "audio/wav" };
    case "FLAC": return { format: new m.FlacOutputFormat(), ending: "flac", type: "audio/flac" };
    case "Ogg": return { format: new m.OggOutputFormat(), ending: has("opus") ? "opus" : "ogg", type: "audio/ogg" };
    case "MP4":
    case "QuickTime File Format": return { format: new m.Mp4OutputFormat({ fastStart: false }), ending: "m4a", type: "audio/mp4" };
    case "WebM": return { format: new m.WebMOutputFormat(), ending: "webm", type: "audio/webm" };
    case "Matroska": return { format: new m.MkvOutputFormat(), ending: "mka", type: "audio/x-matroska" };
    default: throw new AudioTrouble("not-audio");
  }
}

/** The first packet to copy. */
async function firstPacket(track: InputAudioTrack, codec: string, start: number): Promise<EncodedPacket> {
  const { EncodedPacketSink } = await load();
  const sink = new EncodedPacketSink(track);
  const at = (await sink.getKeyPacket(start)) ?? (await sink.getFirstPacket());
  if (!at) throw new AudioTrouble("damaged");
  const before = leadOf(codec, at.duration);
  return before ? ((await sink.getKeyPacket(at.timestamp - before + 1e-6)) ?? (await sink.getFirstPacket())!) : at;
}

/** Uncompressed sound can be cut at any sample. */
function trimSamples(packet: EncodedPacket, { sampleRate, numberOfChannels }: AudioDecoderConfig, codec: string, { start, end }: Piece): EncodedPacket {
  // From the bytes, not the duration, which a Matroska file rounds to the millisecond. "pcm-s24" has 3 a sample, μ-law 1.
  const size = numberOfChannels * (Number(codec.match(/\d+/)?.[0] ?? 8) / 8);
  const frames = Math.floor(packet.data.length / size);
  const from = Math.min(frames, Math.max(0, Math.round((start - packet.timestamp) * sampleRate)));
  const to = Math.min(frames, Math.max(from, Math.round((end - packet.timestamp) * sampleRate)));
  return packet.clone({ data: packet.data.subarray(from * size, to * size), timestamp: packet.timestamp + from / sampleRate, duration: (to - from) / sampleRate });
}

/** Tells an Ogg Opus player how much of the beginning to decode and not play. */
function skipping(config: AudioDecoderConfig, seconds: number): AudioDecoderConfig {
  const bytes = config.description as ArrayBuffer | ArrayBufferView;
  const head = new Uint8Array(ArrayBuffer.isView(bytes) ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : new Uint8Array(bytes)).slice();
  // The count has 16 bits, and is zero when the sound begins after the mark.
  new DataView(head.buffer).setUint16(10, Math.min(0xffff, Math.max(0, Math.round(seconds * OPUS_RATE))), true);
  return { ...config, description: head };
}

type Copy = { codec: string; piece: Piece; /** The time of the source that becomes zero. */ origin: number; meta: EncodedAudioChunkMetadata; config: AudioDecoderConfig };

/** Feeds the packets of the piece to the new file. Returns where in the source the last one ends. */
async function copyPackets(track: InputAudioTrack, first: EncodedPacket, source: EncodedAudioPacketSource, { codec, piece, origin, meta, config }: Copy): Promise<number> {
  const { EncodedPacketSink } = await load();
  let [count, samples, last] = [0, 0, 0];
  for await (const packet of new EncodedPacketSink(track).packets(first)) {
    if (packet.timestamp >= piece.end) break;
    let copy = isPcm(codec) ? trimSamples(packet, config, codec, piece) : packet;
    if (copy.duration <= 0 && isPcm(codec)) continue;
    if (codec === "flac") copy = copy.clone({ data: renumber(copy.data, countsSamples(copy.data) ? samples : count) });
    await source.add(copy.clone({ timestamp: copy.timestamp - origin }), meta);
    count++;
    samples += Math.round(copy.duration * config.sampleRate);
    last = copy.timestamp + copy.duration;
  }
  if (!count) throw new AudioTrouble("damaged");
  return last;
}

export type Cut = { file: File; seconds: number };

export async function cutAudio(file: File, piece: Piece): Promise<Cut> {
  const { ALL_FORMATS, BlobSource, EncodedAudioPacketSource, Input, Output, StreamTarget } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    const codec = await track?.getCodec();
    const config = await track?.getDecoderConfig();
    if (!track || !codec || !config) throw new AudioTrouble("unknown-codec");
    const container = (await input.getFormat()).name;
    // A WebM cannot be written with uncompressed sound, though Chrome records one.
    const { format, ending, type } = await formatFor(file.name, container === "WebM" && isPcm(codec) ? "Matroska" : container);
    const first = await firstPacket(track, codec, piece.start);
    // An MP4 can say "start playing here" with a time before zero. Ogg Opus has a count of samples to skip.
    const isOggOpus = codec === "opus" && container === "Ogg";
    const origin = isPcm(codec) || ending === "m4a" ? piece.start : first.timestamp;
    const meta = { decoderConfig: isOggOpus ? skipping(config, piece.start - first.timestamp) : config };

    const written = blobWriter();
    const output = new Output({ format, target: new StreamTarget(written.writable, { chunked: true, chunkSize: 2 ** 22 }) });
    const source = new EncodedAudioPacketSource(codec);
    output.addAudioTrack(source);
    output.setMetadataTags(tagsOf(await input.getMetadataTags()));
    await output.start();
    const last = await copyPackets(track, first, source, { codec, piece, origin, meta, config });
    await output.finalize();

    const base = file.name.replace(/\.[^.]+$/, "") || "audio";
    // What somebody hears: a skipped beginning does not count, nor does silence before the sound starts.
    const heardFrom = isOggOpus || isPcm(codec) ? Math.max(piece.start, first.timestamp) : origin;
    return { file: written.file(`${base}-cut.${ending}`, type), seconds: last - heardFrom };
  } finally {
    input.dispose();
  }
}

/** Title, artist, cover and the rest stay. The note of how long the old file was does not. */
function tagsOf({ raw, ...tags }: MetadataTags): MetadataTags {
  delete tags.creationTime;
  if (!raw) return tags;
  const kept = { ...raw };
  delete kept.TLEN;
  return { ...tags, raw: kept };
}
