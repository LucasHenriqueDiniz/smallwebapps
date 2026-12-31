/** How loud a recording is, a hundred times a second: all that is kept of its sound to draw it. */

export const PER_SECOND = 100;

export const emptyPeaks = (seconds: number) => new Float32Array(Math.ceil(seconds * PER_SECOND));

/** Adds one channel of a stretch of sound that begins at `from` seconds. The loudest of all channels wins. */
export function addPeaks(peaks: Float32Array, samples: Float32Array, from: number, sampleRate: number): void {
  for (let i = 0; i < samples.length; i++) {
    const bucket = Math.floor((from + i / sampleRate) * PER_SECOND);
    if (bucket < 0 || bucket >= peaks.length) continue;
    const loud = Math.abs(samples[i]);
    if (loud > peaks[bucket]) peaks[bucket] = loud;
  }
}

/** One height for each bar of a stretch, from 0 to 1 of `loudest`. */
export function barsOf(peaks: Float32Array, from: number, to: number, count: number, loudest: number): number[] {
  const step = ((to - from) * PER_SECOND) / count;
  return Array.from({ length: count }, (_, i) => {
    const start = Math.floor(from * PER_SECOND + i * step);
    const end = Math.max(start + 1, Math.floor(from * PER_SECOND + (i + 1) * step));
    let high = 0;
    for (let k = Math.max(0, start); k < Math.min(peaks.length, end); k++) high = Math.max(high, peaks[k]);
    return loudest > 0 ? Math.min(1, high / loudest) : 0;
  });
}

export const loudestOf = (peaks: Float32Array) => peaks.reduce((high, value) => Math.max(high, value), 0);
