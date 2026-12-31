/**
 * A FLAC frame carries its own number. Frames copied out of the middle of a file
 * keep the old ones, and a player would think the piece starts half way through.
 */

/** A frame whose sizes change carries the number of its first sample, not of the frame. */
export const countsSamples = (frame: Uint8Array) => (frame[1] & 1) === 1;

function crc(bytes: Uint8Array, bits: 8 | 16, polynomial: number): number {
  const top = 1 << (bits - 1);
  const mask = (1 << bits) - 1;
  let value = 0;
  for (const byte of bytes) {
    value ^= byte << (bits - 8);
    for (let i = 0; i < 8; i++) value = (value & top ? (value << 1) ^ polynomial : value << 1) & mask;
  }
  return value;
}

export const crc8 = (bytes: Uint8Array) => crc(bytes, 8, 0x07);
export const crc16 = (bytes: Uint8Array) => crc(bytes, 16, 0x8005);

/** How many bytes the number takes: told by the ones at the top of its first byte. */
function codedLength(first: number): number {
  let ones = 0;
  while (ones < 7 && first & (0x80 >> ones)) ones++;
  return ones || 1;
}

/** The same shape as UTF-8, stretched to 36 bits. */
export function codedNumber(value: number): number[] {
  if (value < 0x80) return [value];
  let extra = 1;
  while (value >= 2 ** (5 * extra + 6)) extra++;
  const bytes: number[] = [];
  let rest = value;
  for (let i = 0; i < extra; i++) {
    bytes.unshift(0x80 | (rest % 64));
    rest = Math.floor(rest / 64);
  }
  return [((0xff << (7 - extra)) & 0xff) | rest, ...bytes];
}

/** The same frame with another number, and both of its checks worked out again. */
export function renumber(frame: Uint8Array, number: number): Uint8Array {
  const afterNumber = 4 + codedLength(frame[4]);
  const [sizeCode, rateCode] = [frame[2] >> 4, frame[2] & 15];
  const sizeBytes = sizeCode === 6 ? 1 : sizeCode === 7 ? 2 : 0;
  const rateBytes = rateCode === 12 ? 1 : rateCode === 13 || rateCode === 14 ? 2 : 0;
  const bodyAt = afterNumber + sizeBytes + rateBytes + 1;

  const header = [...frame.subarray(0, 4), ...codedNumber(number), ...frame.subarray(afterNumber, bodyAt - 1)];
  const body = frame.subarray(bodyAt, frame.length - 2);
  const out = new Uint8Array(header.length + 1 + body.length + 2);
  out.set(header);
  out[header.length] = crc8(out.subarray(0, header.length));
  out.set(body, header.length + 1);
  const check = crc16(out.subarray(0, -2));
  out.set([check >> 8, check & 0xff], out.length - 2);
  return out;
}
