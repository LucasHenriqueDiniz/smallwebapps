/** Reads and writes the video with the encoder the browser already has. The library is fetched on the first video. */
import { nextRate, type Clip, type Plan } from "./plan";

const load = () => import("mediabunny");

export type Trouble = "not-a-video" | "undecodable" | "no-encoder";
export class VideoTrouble extends Error {
  constructor(readonly trouble: Trouble) {
    super(trouble);
  }
}

/** Enough frames to know the rate of the rest. */
const SAMPLED = 200;

export const canWriteVideo = () => typeof VideoEncoder !== "undefined" && typeof VideoDecoder !== "undefined";

export async function readClip(file: File): Promise<Clip> {
  const { ALL_FORMATS, BlobSource, Input } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead())) throw new VideoTrouble("not-a-video");
    const [video, audio] = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()];
    if (!video) throw new VideoTrouble("not-a-video");
    if (!(await video.canDecode())) throw new VideoTrouble("undecodable");
    const [seconds, width, height, frames] = [await input.computeDuration(), await video.getDisplayWidth(), await video.getDisplayHeight(), await video.computePacketStats(SAMPLED)];
    const sound = audio && (await audio.canDecode()) ? await audio.computePacketStats(SAMPLED) : null;
    const audioRate = sound && Math.round(sound.averageBitrate);
    // The first frames can be lighter or heavier than the rest. The size of the file is not.
    const videoRate = Math.max(1, (file.size * 8) / seconds - (audioRate ?? 0));
    return { bytes: file.size, seconds, width, height, frameRate: Math.min(240, frames.averagePacketRate), videoRate, audioRate };
  } finally {
    input.dispose();
  }
}

export type Written = { file: File; plan: Plan; isMp4: boolean; sound: "aac" | "opus" | "none" | "lost" };
type Options = { file: File; clip: Clip; plan: Plan; target: number; signal: AbortSignal; onProgress: (share: number, tries: number) => void };

/** Writes it, looks at the size, and writes it again when that is over. Null when it was stopped. */
export async function writeVideo({ file, clip, plan, target, signal, onProgress }: Options): Promise<Written | null> {
  let best: Written | null = null;
  let next: Plan | null = plan;
  for (let tries = 1; next; tries++) {
    const attempt: Written | null = await writeOnce(file, next, signal, (share) => onProgress(share, tries));
    if (!attempt) return null;
    const { size } = attempt.file;
    if (size <= target && size > (best?.file.size ?? 0)) best = attempt;
    const rate = nextRate(next, { bytes: size, seconds: clip.seconds, target, tries, sourceRate: clip.videoRate });
    next = rate === null ? null : { ...next, videoRate: rate };
  }
  return best;
}

async function writeOnce(file: File, plan: Plan, signal: AbortSignal, onProgress: (share: number) => void): Promise<Written | null> {
  const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, Quality, WebMOutputFormat, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec } = await load();
  const { width, height, frameRate } = plan;
  const quality = new Quality({ bitrate: plan.videoRate });
  const codec = await getFirstEncodableVideoCodec(["avc", "vp9", "vp8"], { width, height, quality });
  if (!codec) throw new VideoTrouble("no-encoder");
  const isMp4 = codec === "avc";
  const sound = plan.audioRate === null ? null : new Quality({ bitrate: plan.audioRate });
  const audioCodec = sound && (await getFirstEncodableAudioCodec(isMp4 ? ["aac", "opus"] : ["opus"], { quality: sound, numberOfChannels: 2, sampleRate: 48_000 }));

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const output = new Output({ format: isMp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target: new BufferTarget() });
  try {
    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      // Written straight, since some players ignore the note that says a phone was held upright.
      video: { width, height, fit: "fill", frameRate, codec, quality, forceTranscode: true, allowTransformationMetadata: false },
      audio: sound && audioCodec ? { codec: audioCodec, quality: sound, numberOfChannels: 2, sampleRate: 48_000, forceTranscode: true } : { discard: true },
      // The place and the date the phone wrote down stay behind.
      tags: {},
      showWarnings: false,
    });
    if (!conversion.isValid) throw new VideoTrouble("undecodable");
    conversion.onProgress = onProgress;
    const stop = () => void conversion.cancel();
    signal.addEventListener("abort", stop, { once: true });
    if (signal.aborted) return null;
    try {
      await conversion.execute();
    } catch (reason) {
      if (signal.aborted) return null;
      throw reason;
    } finally {
      signal.removeEventListener("abort", stop);
    }
    if (signal.aborted) return null;
    const name = `${file.name.replace(/\.[^.]+$/, "") || "video"}-small.${isMp4 ? "mp4" : "webm"}`;
    return { file: new File([output.target.buffer!], name, { type: isMp4 ? "video/mp4" : "video/webm" }), plan, isMp4, sound: !sound ? "none" : audioCodec === "aac" ? "aac" : audioCodec ? "opus" : "lost" };
  } finally {
    input.dispose();
  }
}
