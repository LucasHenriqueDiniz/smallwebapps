/**
 * Just enough of the envelope around S/MIME mail (RFC 5652): whether it is locked,
 * and if it is only signed, the message inside. No signature is checked.
 */
import { joinBytes } from "@/lib/bytes";

const SIGNED = "1.2.840.113549.1.7.2";
const ENVELOPED = ["1.2.840.113549.1.7.3", "1.2.840.113549.1.9.16.1.23"];
const SEQUENCE = 0x30;
const OCTET_STRING = 0x04;
const CONSTRUCTED = 0x20;
/** Far more values than a signature with its certificates holds. */
const MOST_NODES = 100_000;
const MOST_DEEP = 32;

type Node = { tag: number; body: Uint8Array; children: Node[] | null };
type Budget = { nodes: number };

const broken = () => new RangeError("not DER");

/** The length written at `at`, and where the value begins. Null when it is open-ended. */
function readLength(bytes: Uint8Array, at: number): { length: number | null; from: number } {
  const first = bytes[at];
  if (first === 0x80) return { length: null, from: at + 1 };
  if (!(first & 0x80)) return { length: first, from: at + 1 };
  const count = first & 0x7f;
  if (count > 6 || at + 1 + count > bytes.length) throw broken();
  let length = 0;
  for (let i = 1; i <= count; i++) length = length * 256 + bytes[at + i];
  return { length, from: at + 1 + count };
}

/** One value and where the next starts. Also reads the open-ended lengths mail programs write. */
function readNode(bytes: Uint8Array, start: number, depth: number, budget: Budget): { node: Node; end: number } {
  if (depth > MOST_DEEP || --budget.nodes < 0 || start + 2 > bytes.length) throw broken();
  const tag = bytes[start];
  const { length, from } = readLength(bytes, start + 1);
  if (length === null) {
    if (!(tag & CONSTRUCTED)) throw broken();
    const children: Node[] = [];
    let at = from;
    // Every turn moves forward by a value at least two bytes long, or throws.
    while (bytes[at] !== 0 || bytes[at + 1] !== 0) {
      const child = readNode(bytes, at, depth + 1, budget);
      children.push(child.node);
      at = child.end;
    }
    return { node: { tag, body: new Uint8Array(), children }, end: at + 2 };
  }
  const end = from + length;
  if (end > bytes.length) throw broken();
  const body = bytes.subarray(from, end);
  if (!(tag & CONSTRUCTED)) return { node: { tag, body, children: null }, end };
  const children: Node[] = [];
  for (let inner = 0; inner < body.length;) {
    const child = readNode(body, inner, depth + 1, budget);
    children.push(child.node);
    inner = child.end;
  }
  return { node: { tag, body, children }, end };
}

function oidOf({ body }: Node): string {
  const parts = [Math.floor(body[0] / 40), body[0] % 40];
  let value = 0;
  for (const byte of body.subarray(1, 32)) {
    value = value * 128 + (byte & 0x7f);
    if (!(byte & 0x80)) {
      parts.push(value);
      value = 0;
    }
  }
  return parts.join(".");
}

const octets = (node: Node): Uint8Array => (node.children ? joinBytes(node.children.map(octets)) : node.body);

export type Sealed = { isLocked: true } | { isLocked: false; content: Uint8Array };

/** Null when these bytes are not S/MIME at all. */
export function openSealed(bytes: Uint8Array): Sealed | null {
  try {
    const root = readNode(bytes, 0, 0, { nodes: MOST_NODES }).node;
    const [type, holder] = root.children ?? [];
    if (root.tag !== SEQUENCE || !type) return null;
    const kind = oidOf(type);
    if (ENVELOPED.includes(kind)) return { isLocked: true };
    if (kind !== SIGNED) return null;
    // SignedData: version, digests, then what was signed.
    const signed = holder?.children?.[0]?.children;
    const wrapped = signed?.[2]?.children?.[1]?.children?.[0];
    if (!wrapped || (wrapped.tag & 0x1f) !== OCTET_STRING) return null;
    return { isLocked: false, content: octets(wrapped) };
  } catch {
    return null;
  }
}
