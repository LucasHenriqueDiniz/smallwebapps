import { readFileSync } from "node:fs";
import { ALL_FORMATS, BlobSource, EncodedPacketSink, Input } from "mediabunny";
import { describe, expect, it } from "vitest";
import { codedNumber, crc16, crc8, renumber } from "./flac-frames";
import { cutAudio } from "./cut-audio";
import { readAudio } from "./open-audio";

/**
 * The fixtures are four seconds of a tone that changes pitch every second (300, 500, 700, 900 Hz), made with
 * `ffmpeg -f lavfi -i aevalsrc=...:d=4` and, by ending: `-c:a libmp3lame -b:a 8k`, `-c:a libopus -b:a 12k`,
 * `-c:a aac -b:a 12k` and `-c:a flac -frame_size 1024`, each with a title. The WAV is made here.
 */
const fixture = (name: string) => new File([readFileSync(new URL(`./fixtures/${name}`, import.meta.url))], name);

/** 8 kHz, mono, 16 bits. Sample n holds n, so a test can tell exactly where a cut landed. */
function countingWav(seconds: number): File {
  const samples = Int16Array.from({ length: 8000 * seconds }, (_, i) => i % 32000);
  const header = new DataView(new ArrayBuffer(44));
  const text = (at: number, value: string) => [...value].forEach((letter, i) => header.setUint8(at + i, letter.charCodeAt(0)));
  text(0, "RIFF");
  header.setUint32(4, 36 + samples.byteLength, true);
  text(8, "WAVEfmt ");
  [16, 1 | (1 << 16), 8000, 16000, 2 | (16 << 16)].forEach((value, i) => header.setUint32(16 + i * 4, value, true));
  text(36, "data");
  header.setUint32(40, samples.byteLength, true);
  return new File([header.buffer, samples], "count.wav");
}

async function look(file: File) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = (await input.getPrimaryAudioTrack())!;
  const packets = [];
  for await (const packet of new EncodedPacketSink(track).packets()) packets.push(packet);
  const tags = await input.getMetadataTags();
  return { codec: await track.getCodec(), packets, tags, seconds: await input.computeDuration(), config: await track.getDecoderConfig() };
}

/** Where in the source the whole run of copied packets sits. A steady tone repeats single packets. */
const first = (packets: { data: Uint8Array }[], source: { data: Uint8Array; timestamp: number }[]) =>
  source.find((_, i) => packets.every(({ data }, k) => source[i + k] && Buffer.from(data).equals(Buffer.from(source[i + k].data))))!.timestamp;

describe("cutAudio", () => {
  it.each([
    // ending, name of the codec, how far before the mark the copy may begin
    ["mp3", "mp3", 0.15],
    ["opus", "opus", 0.1],
    ["m4a", "aac", 0.15],
  ])("copies the marked second of a %s and little else", async (ending, codec, lead) => {
    const source = await look(fixture(`tones.${ending}`));
    const { file, seconds } = await cutAudio(fixture(`tones.${ending}`), { start: 1.5, end: 2.5 });
    const cut = await look(file);

    expect([file.name, cut.codec, cut.tags.title]).toEqual([`tones-cut.${ending}`, codec, "Interview"]);
    // Copied, not written again: the first packet is one of the source's, from just before the mark.
    const from = first(cut.packets, source.packets);
    expect(from).toBeLessThanOrEqual(1.5);
    expect(from).toBeGreaterThanOrEqual(1.5 - lead);
    expect(seconds).toBeGreaterThanOrEqual(0.99);
    expect(seconds).toBeLessThan(1.3);
  });

  it("tells an Ogg Opus player to skip what comes before the mark", async () => {
    const source = await look(fixture("tones.opus"));
    const { file } = await cutAudio(fixture("tones.opus"), { start: 1.5, end: 2.5 });
    const cut = await look(file);
    const head = cut.config!.description as Uint8Array;
    const skipped = new DataView(head.buffer, head.byteOffset).getUint16(10, true) / 48000;
    expect(first(cut.packets, source.packets) + skipped).toBeCloseTo(1.5, 3);
  });

  it("cuts a WAV on the very sample", async () => {
    const { file, seconds } = await cutAudio(countingWav(4), { start: 1.25, end: 2.5 });
    const samples = new Int16Array(await file.slice(file.size - 8000 * 1.25 * 2).arrayBuffer());
    expect([file.name, seconds]).toEqual(["count-cut.wav", 1.25]);
    expect([samples[0], samples.at(-1)]).toEqual([10000, 19999]);
    expect((await look(file)).seconds).toBeCloseTo(1.25, 6);
  });

  it("numbers the frames of a FLAC from the beginning", async () => {
    const source = await look(fixture("tones.flac"));
    const { file } = await cutAudio(fixture("tones.flac"), { start: 1.5, end: 2.5 });
    const cut = await look(file);
    expect(cut.packets[0].timestamp).toBe(0);
    expect(cut.packets.map(({ data }) => data[4])).toEqual(cut.packets.map((_, i) => i));
    expect(cut.tags.title).toBe("Interview");
    // The sound itself is untouched: everything after the header of each frame is the source's.
    const at = source.packets.findIndex(({ timestamp, duration }) => timestamp + duration > 1.5);
    expect(Buffer.from(cut.packets[1].data.subarray(6, -2))).toEqual(Buffer.from(source.packets[at + 1].data.subarray(6, -2)));
    for (const { data } of cut.packets) expect(crc16(data)).toBe(0);
  });

  it("goes to the end when the mark is past it", async () => {
    const { seconds } = await cutAudio(fixture("tones.mp3"), { start: 3, end: 99 });
    expect(seconds).toBeGreaterThan(0.95);
    expect(seconds).toBeLessThan(1.3);
  });
});

describe("flac frames", () => {
  it("writes numbers the way FLAC reads them", () => {
    expect([0, 127, 128, 2047, 2048, 65536].map(codedNumber)).toEqual([[0], [127], [0xc2, 0x80], [0xdf, 0xbf], [0xe0, 0xa0, 0x80], [0xf0, 0x90, 0x80, 0x80]]);
  });

  it("changes the number without breaking either check", async () => {
    const [{ data }] = (await look(fixture("tones.flac"))).packets;
    const frame = renumber(data, 5000);
    // Two bytes longer than a frame number below 128.
    expect(frame.length).toBe(data.length + 2);
    expect(crc16(frame)).toBe(0);
    const header = frame.subarray(0, 4 + 3 + (data[2] >> 4 === 7 ? 2 : data[2] >> 4 === 6 ? 1 : 0));
    expect(crc8(header)).toBe(frame[header.length]);
    expect(Buffer.from(renumber(frame, 0))).toEqual(Buffer.from(data));
  });
});

describe("readAudio", () => {
  it("says how long it is and whose", async () => {
    await expect(readAudio(fixture("tones.mp3"))).resolves.toMatchObject({ codec: "mp3", title: "Interview", artist: "Ana" });
    expect((await readAudio(countingWav(2))).seconds).toBe(2);
  });

  it("turns down what is not a sound file", async () => {
    await expect(readAudio(new File(["hello, this is a letter"], "letter.mp3"))).rejects.toMatchObject({ trouble: "not-audio" });
    await expect(readAudio(new File([], "empty.wav"))).rejects.toMatchObject({ trouble: "not-audio" });
  });
});
