/** The S/MIME envelope (RFC 5652), written by hand for the tests. */
export function der(tag: number, ...body: (number | Uint8Array)[]): Buffer {
  const inner = Buffer.concat(body.map((each) => (typeof each === "number" ? Buffer.from([each]) : each)));
  const size = inner.length;
  const head = size < 128 ? [tag, size] : [tag, 0x83, (size >> 16) & 255, (size >> 8) & 255, size & 255];
  return Buffer.concat([Buffer.from(head), inner]);
}

const oid = (last: number) => der(0x06, Uint8Array.from([0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, last]));

/** Signed in one piece, with `content` inside. */
export const signed = (content: Uint8Array) =>
  der(0x30, oid(2), der(0xa0, der(0x30, der(0x02, 1), der(0x31), der(0x30, oid(1), der(0xa0, der(0x04, content))))));

export const locked = () => der(0x30, oid(3), der(0xa0, der(0x30)));
