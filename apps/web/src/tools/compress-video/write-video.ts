/** Reads and writes the video with the encoder the browser already has. The library is fetched on the first video. */
import type { InputAudioTrack } from "mediabunny";
import { nextPlan, SOUND_RATES, type Clip, type Plan, type Sound } from "./plan";

export type Trouble = "not-loaded" | "unreadable" | "not-a-video" | "damaged" | "undecodable" | "no-encoder";
export class VideoTrouble extends Error {
  constructor(readonly trouble: Trouble) {
    super(trouble);
  }
}

const load = () => import("mediabunny").catch(() => { throw new VideoTrouble("not-loaded"); });

/** Frames looked at to know the rate of the rest. A recording of a screen can stand still at first. */
const SAMPLED = 3000;
/** What every written sound track has, whatever the original had. */
const STEREO = { numberOfChannels: 2, sampleRate: 48_000 };

export const canWriteVideo = () => typeof VideoEncoder !== "undefined" && typeof VideoDecoder !== "undefined";

async function readSound(track: InputAudioTrack): Promise<Sound> {
  const { canEncodeAudio, Quality } = await load();
  const { averageBitrate } = await track.computePacketStats(SAMPLED);
  const isReadable = await track.canDecode();
  const ratesOf = async (codec: Sound["codec"]) => {
    const accepted = await Promise.all(SOUND_RATES.map((bitrate) => isReadable && canEncodeAudio(codec, { ...STEREO, quality: new Quality({ bitrate }) })));
    return SOUND_RATES.filter((_, i) => accepted[i]);
  };
  const aac = await ratesOf("aac");
  const codec = aac.length > 0 ? "aac" : "opus";
  return { rate: averageBitrate, canCopy: (await track.getCodec()) === "aac", codec, writes: aac.length > 0 ? aac : await ratesOf(codec) };
}

export async function readClip(file: File): Promise<Clip> {
  const { ALL_FORMATS, BlobSource, Input } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead())) throw new VideoTrouble("not-a-video");
    const [video, audio] = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()];
    if (!video) throw new VideoTrouble("not-a-video");
    if (!(await video.canDecode())) throw new VideoTrouble("undecodable");
    const [seconds, width, height, frames] = [await input.computeDuration(), await video.getDisplayWidth(), await video.getDisplayHeight(), await video.computePacketStats(SAMPLED)];
    if (!(seconds > 0)) throw new VideoTrouble("not-a-video");
    const sound = audio && (await readSound(audio));
    // The first frames can be lighter or heavier than the rest. The size of the file is not.
    const videoRate = Math.max(1, (file.size * 8) / seconds - (sound?.rate ?? 0));
    return { bytes: file.size, seconds, width, height, frameRate: Math.min(240, frames.averagePacketRate), videoRate, sound };
  } catch (reason) {
    if (reason instanceof VideoTrouble) throw reason;
    // A file that is only in the cloud, or on a card that was pulled out.
    const isOutOfReach = reason instanceof DOMException && ["NotReadableError", "NotFoundError"].includes(reason.name);
    throw new VideoTrouble(isOutOfReach ? "unreadable" : "damaged");
  } finally {
    input.dispose();
  }
}

export type Written = { file: File; plan: Plan; isMp4: boolean; sound: "plays" | "may-not-play" | "none" | "lost" };
type Options = { file: File; clip: Clip; plan: Plan; target: number; signal: AbortSignal; onProgress: (share: number, tries: number) => void };

/** Writes it, looks at the size, and writes it again when that is off. What it has by then when it is stopped, which can be nothing. */
export async function writeVideo({ file, clip, plan, target, signal, onProgress }: Options): Promise<Written | null> {
  let best: Written | null = null;
  let before: number | null = null;
  let next: Plan | null = plan;
  for (let tries = 1; next; tries++) {
    const attempt: Written | null = await writeOnce(file, clip, next, signal, (share) => onProgress(share, tries)).catch((reason) => {
      // A copy that fits is worth more than knowing why a better one failed.
      if (best) return null;
      throw reason;
    });
    if (!attempt) break;
    const { size } = attempt.file;
    if (size <= target && size > (best?.file.size ?? 0)) best = attempt;
    next = nextPlan(next, { bytes: size, target, tries, clip, before });
    before = size;
  }
  return best;
}

async function writeOnce(file: File, clip: Clip, plan: Plan, signal: AbortSignal, onProgress: (share: number) => void): Promise<Written | null> {
  const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, Quality, WebMOutputFormat, getFirstEncodableVideoCodec } = await load();
  const { width, height, sound } = plan;
  const quality = new Quality({ bitrate: plan.videoRate });
  const codec = await getFirstEncodableVideoCodec(["avc", "vp9", "vp8"], { width, height, quality });
  if (!codec) throw new VideoTrouble("no-encoder");
  const isMp4 = codec === "avc";
  // A WebM takes no AAC.
  const soundCodec = isMp4 ? clip.sound?.codec : "opus";
  const isCopied = sound?.isCopy && (isMp4 || clip.sound?.writes.length === 0);

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const output = new Output({ format: isMp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target: new BufferTarget() });
  try {
    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      video: {
        width,
        height,
        fit: "fill",
        codec,
        quality,
        // Only to slow it down. A recording with a changing rate keeps its own times.
        ...(plan.frameRate < clip.frameRate ? { frameRate: plan.frameRate } : {}),
        forceTranscode: true,
        // Turned for good, since some players ignore the note that says a phone was held upright.
        allowTransformationMetadata: false,
      },
      // Without a wish the sound is copied, or written in whatever the file can take.
      audio: !sound ? { discard: true } : isCopied ? {} : { codec: soundCodec, quality: new Quality({ bitrate: sound.rate }), ...STEREO, forceTranscode: true },
      // The place and the date the phone wrote down stay behind.
      tags: {},
      showWarnings: false,
    });
    if (!conversion.isValid || !conversion.utilizedTracks.some((track) => track.isVideoTrack())) throw new VideoTrouble("undecodable");
    conversion.onProgress = onProgress;
    const stop = () => void conversion.cancel();
    if (signal.aborted) return null;
    signal.addEventListener("abort", stop, { once: true });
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
    const hasSound = conversion.utilizedTracks.some((track) => track.isAudioTrack());
    const plays = isMp4 && (isCopied ? clip.sound?.canCopy : soundCodec === "aac");
    return {
      file: new File([output.target.buffer!], name, { type: isMp4 ? "video/mp4" : "video/webm" }),
      plan,
      isMp4,
      sound: !sound ? "none" : !hasSound ? "lost" : plays ? "plays" : "may-not-play",
    };
  } finally {
    input.dispose();
  }
}
