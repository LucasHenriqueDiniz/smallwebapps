import { readFileSync } from "node:fs";
import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, EncodedPacketSink, Input, MkvOutputFormat, Output } from "mediabunny";
import { describe, expect, it } from "vitest";
import { codedNumber, crc16, crc8, renumber } from "./flac-frames";
import { cutAudio } from "./cut-audio";
import { readAudio } from "./open-audio";
import { precisionNote } from "./words";

/**
 * The fixtures are four seconds of a tone that changes pitch every second (300, 500, 700, 900 Hz), made with
 * `ffmpeg -f lavfi -i aevalsrc=...:d=4` and, by ending: `-c:a libmp3lame -b:a 8k`, `-c:a libopus -b:a 12k`,
 * `-c:a aac -b:a 12k` and `-c:a flac -frame_size 1024`, each with a title. `late.opus` is a second of 440 Hz whose sound starts at 2 s (`-output_ts_offset 2`). The WAV
 * is made here.
 */
const fixture = (name: string) => new File([readFileSync(new URL(`./fixtures/${name}`, import.meta.url))], name);

/** Mono, 16 bits, at 8 kHz unless said otherwise. Sample n holds n, so a test can tell exactly where a cut landed. */
function countingWav(seconds: number, rate = 8000): File {
  const samples = Int16Array.from({ length: rate * seconds }, (_, i) => i % 32000);
  const header = new DataView(new ArrayBuffer(44));
  const text = (at: number, value: string) => [...value].forEach((letter, i) => header.setUint8(at + i, letter.charCodeAt(0)));
  text(0, "RIFF");
  header.setUint32(4, 36 + samples.byteLength, true);
  text(8, "WAVEfmt ");
  [16, 1 | (1 << 16), rate, rate * 2, 2 | (16 << 16)].forEach((value, i) => header.setUint32(16 + i * 4, value, true));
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

/** The M4A, saying it is Apple Lossless: the name of the format, and the box only AAC has put out of sight. */
function appleLossless(): File {
  const bytes = readFileSync(new URL("./fixtures/tones.m4a", import.meta.url));
  const inside = bytes.indexOf("stsd");
  bytes.write("alac", bytes.indexOf("mp4a", inside));
  bytes.write("free", bytes.indexOf("esds", inside));
  return new File([bytes], "song.m4a");
}

const webm = (name: string) => new File([readFileSync(new URL("../trim-video/fixtures/clip.webm", import.meta.url))], name);

describe("an Opus whose sound starts after the mark", () => {
  it("skips nothing and counts only what there is", async () => {
    const { file, seconds } = await cutAudio(fixture("late.opus"), { start: 1, end: 2.5 });
    const head = (await look(file)).config!.description as Uint8Array;
    expect(new DataView(head.buffer, head.byteOffset).getUint16(10, true)).toBe(0);
    expect(seconds).toBeGreaterThan(0.45);
    expect(seconds).toBeLessThan(0.6);
  });
});

describe("what cannot be cut", () => {
  it("is named when the file is opened", async () => {
    const packed = countingWav(1);
    const bytes = new Uint8Array(await packed.arrayBuffer());
    bytes[20] = 17; // IMA ADPCM
    await expect(readAudio(new File([bytes], "memo.wav"))).rejects.toMatchObject({ trouble: "packed-wav" });
    await expect(readAudio(appleLossless())).rejects.toMatchObject({ trouble: "apple-lossless" });
  });
});

describe("a browser's own recording", () => {
  it.each(["memo.webm", "memo.ogg"])("is cut as the WebM it is, whatever it is called (%s)", async (name) => {
    const { file, seconds } = await cutAudio(webm(name), { start: 1, end: 3 });
    const cut = await look(file);
    expect([file.name, file.type, cut.codec]).toEqual(["memo-cut.webm", "audio/webm", "opus"]);
    expect(seconds).toBeGreaterThan(1.99);
    expect(seconds).toBeLessThan(2.2);
  });
});

async function asMatroska(file: File): Promise<File> {
  const output = new Output({ format: new MkvOutputFormat(), target: new BufferTarget() });
  const conversion = await Conversion.init({ input: new Input({ source: new BlobSource(file), formats: ALL_FORMATS }), output, showWarnings: false });
  await conversion.execute();
  return new File([output.target.buffer!], "count.mka");
}

describe("uncompressed sound in a Matroska file", () => {
  // Its times are rounded to the millisecond, so a packet's duration does not say how many samples it holds.
  it.each([[1.25, 2.5], [1.0303, 2.0707], [0.501, 1.999]])("is cut between whole samples, from %s to %s s", async (start, end) => {
    const { file } = await cutAudio(await asMatroska(countingWav(4, 48_000)), { start, end });
    const { packets } = await look(file);
    expect(packets.map(({ data }) => data.length % 2)).toEqual(packets.map(() => 0));
    const bytes = new Uint8Array(packets.flatMap(({ data }) => [...data]));
    // Sample n holds n, up to 32 000. A millisecond is 48 of them.
    expect(Math.abs(new Int16Array(bytes.buffer)[0] - ((start * 48_000) % 32_000))).toBeLessThanOrEqual(49);
    expect(Math.abs(bytes.length / 2 - (end - start) * 48_000)).toBeLessThanOrEqual(97);
  });
});

/** Chrome can record uncompressed sound as WebM, which its own format does not allow and nothing else writes. */
async function asWebm(file: File): Promise<File> {
  const bytes = Buffer.from(await (await asMatroska(file)).arrayBuffer());
  bytes.write("webm\0\0\0\0", bytes.indexOf("matroska"));
  return new File([bytes], "memo.webm");
}

it("cuts uncompressed sound in a WebM into a Matroska file, which can hold it", async () => {
  const { file, seconds } = await cutAudio(await asWebm(countingWav(4, 48_000)), { start: 1, end: 2 });
  expect([file.name, (await look(file)).codec]).toEqual(["memo-cut.mka", "pcm-s16"]);
  expect(seconds).toBeCloseTo(1, 2);
});

describe("how close the cut lands", () => {
  it.each(["tones.mp3", "tones.flac", "tones.opus", "tones.m4a"])("is what %s was said to", async (name) => {
    const source = await look(fixture(name));
    const { slack } = await readAudio(fixture(name));
    for (const start of [1.03, 1.3, 1.5, 1.77, 2.01]) {
      const { file, seconds } = await cutAudio(fixture(name), { start, end: start + 1 });
      // An M4A and an Ogg Opus tell the player where to begin; the others begin with their first packet.
      // The number at the head of a FLAC frame is written anew, so it is left out of the comparison.
      const sound = (packets: typeof source.packets) => (name.endsWith("flac") ? packets.map((packet) => ({ data: packet.data.subarray(6, -2), timestamp: packet.timestamp })) : packets);
      const early = /m4a|opus/.test(name) ? 0 : start - first(sound((await look(file)).packets), sound(source.packets));
      expect(early).toBeLessThanOrEqual(slack);
      expect(seconds - early - 1).toBeLessThanOrEqual(slack);
    }
  });

  it("is worked out from the packets of the file", async () => {
    // 576 samples at 16 kHz: two packets ahead of the one the mark is in.
    expect((await readAudio(fixture("tones.mp3"))).slack).toBeCloseTo(0.108, 3);
    expect((await readAudio(fixture("tones.flac"))).slack).toBeCloseTo(0.128, 3);
    expect((await readAudio(countingWav(1))).slack).toBe(0);
    expect(precisionNote(0.108)).toContain("within 0.11 s");
    expect(precisionNote(0.256)).toContain("within 0.26 s");
    expect(precisionNote(0)).toContain("exactly");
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
