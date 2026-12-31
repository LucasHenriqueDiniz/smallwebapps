import { describe, expect, it } from "vitest";
import { addPeaks, barsOf, emptyPeaks, loudestOf } from "./peaks";

const sine = (seconds: number, height: number, rate = 8000) => Float32Array.from({ length: seconds * rate }, (_, i) => height * Math.sin((2 * Math.PI * 440 * i) / rate));

describe("peaks", () => {
  it("keeps the height of a tone, a hundred times a second", () => {
    const peaks = emptyPeaks(2);
    addPeaks(peaks, sine(2, 0.5), 0, 8000);
    expect(peaks).toHaveLength(200);
    expect(Math.min(...peaks)).toBeGreaterThan(0.49);
    expect(loudestOf(peaks)).toBeCloseTo(0.5, 3);
  });

  it("keeps silence silent, and draws it flat rather than dividing by nothing", () => {
    const peaks = emptyPeaks(1);
    addPeaks(peaks, new Float32Array(8000), 0, 8000);
    expect(barsOf(peaks, 0, 1, 4, loudestOf(peaks))).toEqual([0, 0, 0, 0]);
  });

  it("takes the louder of two channels, wherever each is loud", () => {
    const peaks = emptyPeaks(2);
    const [left, right] = [sine(1, 0.8), sine(1, 0.2)];
    addPeaks(peaks, left, 0, 8000);
    addPeaks(peaks, right, 0, 8000);
    addPeaks(peaks, right, 1, 8000);
    addPeaks(peaks, left, 1, 8000);
    expect(barsOf(peaks, 0, 2, 2, 0.8).map((bar) => bar.toFixed(2))).toEqual(["1.00", "1.00"]);
  });

  it("puts each stretch where it belongs and ignores what lies outside", () => {
    const peaks = emptyPeaks(3);
    addPeaks(peaks, sine(1, 0.4), 1, 8000);
    addPeaks(peaks, sine(1, 0.9), -1, 8000);
    addPeaks(peaks, sine(1, 0.9), 3, 8000);
    expect(barsOf(peaks, 0, 3, 3, 1).map((bar) => bar.toFixed(1))).toEqual(["0.0", "0.4", "0.0"]);
  });

  it("draws a close up with more bars than it has numbers", () => {
    const peaks = emptyPeaks(1);
    addPeaks(peaks, sine(1, 1), 0, 8000);
    expect(barsOf(peaks, 0.5, 0.51, 5, 1).every((bar) => bar > 0.9)).toBe(true);
  });
});
