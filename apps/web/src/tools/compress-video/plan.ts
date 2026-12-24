/** Works out how to write a video so that it comes out under a size. */
export type Clip = {
  bytes: number;
  seconds: number;
  width: number;
  height: number;
  frameRate: number;
  /** Bits per second. */
  videoRate: number;
  /** Null when it has no sound. */
  audioRate: number | null;
};

export type Plan = {
  width: number;
  height: number;
  frameRate: number;
  videoRate: number;
  /** Null when there is no sound to write. */
  audioRate: number | null;
  /** How it is going to look beside the original. */
  look: "same" | "good" | "soft" | "rough";
};

/** People count in millions, and so do most of the places that set the limit. The ones that do not allow a little more. */
export const MB = 1_000_000;

/** What the file takes besides the picture and the sound: a few bytes to find each frame. */
const [BYTES_A_FRAME, SOUND_PACKETS, BYTES_AT_THE_START] = [14, 47, 4_000];
/** An encoder goes over its rate as easily as under it. */
const CAREFUL = 0.96;

const SOUND_RATES = [128_000, 96_000, 64_000, 48_000, 32_000];
/** The most the sound may take of the whole. */
const SOUND_SHARE = 0.2;

/** Heights a video is written in, the short side of it, from large to small. */
const SHORT_SIDES = [2160, 1440, 1080, 720, 540, 480, 360, 240];
const [SMOOTH, ENOUGH_FRAMES] = [30, 24];
/** Bits for each pixel of each frame. Under the first a video looks washed, under the last it is mush. */
const [GOOD, SOFT, WORST] = [0.075, 0.045, 0.022];

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);

/** Null when no video of this length fits: a two hour film in 10 MB. */
export function planFor(clip: Clip, target: number): Plan | null {
  const { seconds, width, height } = clip;
  const frameRate = Math.min(clip.frameRate, SMOOTH);
  const overhead = BYTES_AT_THE_START + seconds * (frameRate * BYTES_A_FRAME + (clip.audioRate === null ? 0 : SOUND_PACKETS * BYTES_A_FRAME));
  const rate = ((target * CAREFUL - overhead) * 8) / seconds;
  const audioRate = clip.audioRate === null ? null : Math.min(clip.audioRate, SOUND_RATES.find((one) => one <= rate * SOUND_SHARE) ?? SOUND_RATES[SOUND_RATES.length - 1]);
  // More than the original had is weight without a picture.
  const videoRate = Math.min(rate - (audioRate ?? 0), clip.videoRate);
  const short = Math.min(width, height);
  const sizes = [short, ...SHORT_SIDES.filter((side) => side < short)];

  const bitsAt = (side: number, frames: number) => videoRate / (((width * side) / short) * ((height * side) / short) * frames);
  const size = (side: number) => ({ width: even((width * side) / short), height: even((height * side) / short) });
  const isUntouched = videoRate >= clip.videoRate * 0.8 && frameRate === clip.frameRate;
  if (isUntouched) return { ...size(short), frameRate, videoRate, audioRate, look: "same" };

  const good = sizes.find((side) => bitsAt(side, frameRate) >= GOOD && side >= Math.min(short, 540)) ?? sizes.find((side) => bitsAt(side, frameRate) >= SOFT);
  if (good) return { ...size(good), frameRate, videoRate, audioRate, look: bitsAt(good, frameRate) >= GOOD && good >= Math.min(short, 540) ? "good" : "soft" };
  const last = sizes[sizes.length - 1];
  const slower = Math.min(frameRate, ENOUGH_FRAMES);
  return bitsAt(last, slower) >= WORST ? { ...size(last), frameRate: slower, videoRate, audioRate, look: "rough" } : null;
}

/** The longest video that still fits, in seconds, for when this one does not. */
export function longestFor(clip: Clip, target: number): number {
  let [fits, tooLong] = [0, clip.seconds];
  while (tooLong - fits > 1) {
    const middle = (fits + tooLong) / 2;
    if (planFor({ ...clip, seconds: middle }, target)) fits = middle;
    else tooLong = middle;
  }
  return Math.floor(fits);
}

const MOST_TRIES = 3;
/** Under this share of what was asked for, there is room for a better picture. */
const TOO_SMALL = 0.7;

/** After writing it once: the rate to try next, or null when this one will do. */
export function nextRate({ videoRate, audioRate }: Plan, { bytes, seconds, target, tries, sourceRate }: { bytes: number; seconds: number; target: number; tries: number; sourceRate: number }): number | null {
  if (tries >= MOST_TRIES) return null;
  const spent = (bytes * 8) / seconds - (audioRate ?? 0);
  const wanted = (target * CAREFUL * 8) / seconds - (audioRate ?? 0);
  if (spent <= 0 || wanted <= 0) return null;
  if (bytes > target) return Math.floor(videoRate * Math.min(0.92, (wanted / spent) * 0.97));
  if (bytes < target * TOO_SMALL && videoRate < sourceRate * 0.8) return Math.floor(Math.min(sourceRate, videoRate * Math.min(2, (wanted / spent) * 0.94)));
  return null;
}
