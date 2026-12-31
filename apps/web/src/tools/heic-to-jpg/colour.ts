/** Work on the raw pixels, four numbers each: red, green, blue and how solid. */

/** Display P3 to sRGB, both with light made linear. From the CSS Color 4 matrices. */
const P3_TO_SRGB = [
  [1.2249402, -0.2249402, 0],
  [-0.0420569, 1.0420569, 0],
  [-0.0196376, -0.0786361, 1.0982737],
];

/** The two spaces bend light the same way. */
const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const fromLinear = (value: number) => (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055);

const STEPS = 4096;

/** Rewrites Display P3 numbers as sRGB ones, for a browser that draws in sRGB only. */
export function p3ToSrgb(data: Uint8ClampedArray): void {
  const linear = Float32Array.from({ length: 256 }, (_, i) => toLinear(i / 255));
  // Looked up, because the power of a number is slow 144 million times over.
  const encoded = Uint8ClampedArray.from({ length: STEPS + 1 }, (_, i) => Math.round(fromLinear(i / STEPS) * 255));
  for (let at = 0; at < data.length; at += 4) {
    const [r, g, b] = [linear[data[at]], linear[data[at + 1]], linear[data[at + 2]]];
    for (let channel = 0; channel < 3; channel++) {
      const [fromR, fromG, fromB] = P3_TO_SRGB[channel];
      const value = Math.min(1, Math.max(0, fromR * r + fromG * g + fromB * b));
      data[at + channel] = encoded[Math.round(value * STEPS)];
    }
  }
}

/** A JPG cannot be see-through, so whatever is, lies on white. */
export function onWhite(data: Uint8ClampedArray): void {
  for (let at = 0; at < data.length; at += 4) {
    const solid = data[at + 3] / 255;
    for (let channel = 0; channel < 3; channel++) data[at + channel] = data[at + channel] * solid + 255 * (1 - solid);
    data[at + 3] = 255;
  }
}
