/** A block of Outlook properties as winmail.dat writes it (MS-OXTNEF 2.1.3.4, types of MS-OXCDATA). */
import { viewOf } from "@/lib/bytes";

export type Value = { type: number; bytes: Uint8Array };
/** Properties by their id, without the named ones, which nothing here reads. */
export type Props = Map<number, Value>;

// Type 0x0001 is PtypNull: a property with no value.
const FIXED: Record<number, number> = { 0x0001: 0, 0x0002: 4, 0x0003: 4, 0x0004: 4, 0x0005: 8, 0x0006: 8, 0x0007: 8, 0x000a: 4, 0x000b: 4, 0x0014: 8, 0x0040: 8, 0x0048: 16 };
// Object, the two strings, server id, restriction, rule action and binary: each says its length.
const VARIABLE = new Set([0x000d, 0x001e, 0x001f, 0x00fb, 0x00fd, 0x00fe, 0x0102]);
const MULTIPLE = 0x1000;
const PADDED_TO = 4;

export class Cursor {
  at = 0;
  private readonly view: DataView;
  constructor(readonly bytes: Uint8Array) {
    this.view = viewOf(bytes);
  }
  get left() {
    return this.bytes.length - this.at;
  }
  u16() {
    this.need(2);
    return this.view.getUint16((this.at += 2) - 2, true);
  }
  u32() {
    this.need(4);
    return this.view.getUint32((this.at += 4) - 4, true);
  }
  take(length: number) {
    this.need(length);
    return this.bytes.subarray(this.at, (this.at += length));
  }
  private need(length: number) {
    if (length > this.left) throw new RangeError("cut short");
  }
}

const pad = (length: number) => (PADDED_TO - (length % PADDED_TO)) % PADDED_TO;

/** Fills `props` as it goes, so what came before something unreadable is kept by the caller. */
export function readProps(cursor: Cursor, props: Props = new Map()): Props {
  for (let count = cursor.u32(); count > 0; count--) {
    const type = cursor.u16();
    const id = cursor.u16();
    if (id >= 0x8000) skipName(cursor);
    const base = type & ~MULTIPLE;
    const isVariable = VARIABLE.has(base);
    const size = FIXED[base];
    if (!isVariable && size === undefined) throw new RangeError(`unknown property type ${type}`);
    // A value of no bytes is never counted out: four billion of them would take no file at all.
    const values = size === 0 ? 0 : isVariable || type & MULTIPLE ? cursor.u32() : 1;
    for (let i = 0; i < values; i++) {
      const length = isVariable ? cursor.u32() : size;
      const bytes = cursor.take(length);
      cursor.take(Math.min(pad(length), cursor.left));
      if (i === 0 && id < 0x8000) props.set(id, { type: base, bytes });
    }
  }
  return props;
}

/** A property made up by some program carries its own name, which is only stepped over. */
function skipName(cursor: Cursor) {
  cursor.take(16);
  if (cursor.u32() === 0) return void cursor.take(4);
  const length = cursor.u32();
  cursor.take(length + pad(length));
}
