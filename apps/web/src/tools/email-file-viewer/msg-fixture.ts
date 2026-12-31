/**
 * Writes small .msg files for the tests, with the compound-file writer that ships in
 * @kenjiuno/msgreader (MS-CFB and MS-OXMSG). Made-up people only.
 */
import { burn, type Entry } from "@kenjiuno/msgreader/lib/Burner";

/** A tag is the property id and its type, as 0x0037001f for the subject. */
export type Prop = [tag: number, value: string | number | Uint8Array | Date];
export type MsgSpec = {
  props: Prop[];
  recipients?: Prop[][];
  attachments?: { props: Prop[]; embedded?: MsgSpec }[];
  /** Named properties of one set, numbered from 0x8000 in this order. */
  named?: { guid: number[]; ids: number[] };
};

const [DIRECTORY, DOCUMENT, ROOT] = [1, 2, 5];
const EPOCH_1970_MS = 11_644_473_600_000;
const hex = (value: number, digits: number) => value.toString(16).padStart(digits, "0").toUpperCase();

const utf16 = (text: string) => new Uint8Array(Buffer.from(text, "utf16le"));

type Tree = { name: string; data?: Uint8Array; children?: Tree[] };

function propertyStream(header: number, props: Prop[]): Tree {
  const fixed = props.filter(([, value]) => typeof value === "number" || value instanceof Date);
  const data = new Uint8Array(header + fixed.length * 16);
  const view = new DataView(data.buffer);
  fixed.forEach(([tag, value], i) => {
    const at = header + i * 16;
    view.setUint32(at, tag, true);
    view.setUint32(at + 4, 6, true);
    if (value instanceof Date) view.setBigUint64(at + 8, BigInt(value.getTime() + EPOCH_1970_MS) * 10_000n, true);
    else view.setUint32(at + 8, value as number, true);
  });
  return { name: "__properties_version1.0", data };
}

const streams = (props: Prop[]): Tree[] => props.flatMap(([tag, value]) => {
  if (typeof value === "number" || value instanceof Date) return [];
  const data = typeof value !== "string" ? value : (tag & 0xffff) === 0x001f ? utf16(value) : new Uint8Array(Buffer.from(value, "latin1"));
  return [{ name: `__substg1.0_${hex(tag, 8)}`, data }];
});

function nameIds({ guid, ids }: NonNullable<MsgSpec["named"]>): Tree {
  const entries = new Uint8Array(ids.length * 8);
  const view = new DataView(entries.buffer);
  ids.forEach((id, i) => {
    view.setUint32(i * 8, id, true);
    view.setUint16(i * 8 + 4, 3 << 1, true);
    view.setUint16(i * 8 + 6, i, true);
  });
  return { name: "__nameid_version1.0", children: [
    { name: "__substg1.0_00020102", data: new Uint8Array(guid) },
    { name: "__substg1.0_00030102", data: entries },
    { name: "__substg1.0_00040102", data: new Uint8Array(4) },
  ] };
}

function contents(spec: MsgSpec, header: number): Tree[] {
  const folders = (prefix: string, list: { props: Prop[]; embedded?: MsgSpec }[]) => list.map(({ props, embedded }, i) => ({
    name: `${prefix}_#${hex(i, 8)}`,
    children: [propertyStream(8, props), ...streams(props), ...(embedded ? [{ name: "__substg1.0_3701000D", children: contents(embedded, 24) }] : [])],
  }));
  return [
    propertyStream(header, spec.props),
    ...streams(spec.props),
    ...folders("__recip_version1.0", (spec.recipients ?? []).map((props) => ({ props }))),
    ...folders("__attach_version1.0", spec.attachments ?? []),
    ...(spec.named ? [nameIds(spec.named)] : []),
  ];
}

export function buildMsg(spec: MsgSpec): Uint8Array {
  const entries: Entry[] = [{ name: "Root Entry", type: ROOT, children: [], length: 0 }];
  const add = (parent: number, { name, data, children }: Tree) => {
    const at = entries.length;
    entries[parent].children!.push(at);
    if (data) entries.push({ name, type: DOCUMENT, binaryProvider: () => data, length: data.length });
    else {
      entries.push({ name, type: DIRECTORY, children: [], length: 0 });
      children!.forEach((child) => add(at, child));
    }
  };
  contents(spec, 32).forEach((tree) => add(0, tree));
  return burn(entries);
}
