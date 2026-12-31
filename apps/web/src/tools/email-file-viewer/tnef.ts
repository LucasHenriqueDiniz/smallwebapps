/** winmail.dat (MS-OXTNEF): what Outlook's own rich format leaves in the mail of everybody else. */
import { ascii, viewOf } from "@/lib/bytes";
import { decodeText, labelOfCodepage } from "./codepage";
import { Cursor, readProps, type Props, type Value } from "./mapi";
import { emptyMail, MailProblem, type Mail, type Part, type Person } from "./model";
import { safeName, typeOfName } from "./names";
import { rtfFromCompressed, trimNulls } from "./rtf";

const SIGNATURE = 0x223e9f78;
const ATTRIBUTE = { subject: 0x8004, body: 0x800c, sent: 0x8005, codepage: 0x9007, props: 0x9003, recipients: 0x9004, rendering: 0x9002, title: 0x8010, data: 0x800f, attached: 0x9005 };
const ATTACHMENT_LEVEL = 2;
const MESSAGE_LEVEL = 1;
/** IID_IMessage, the mark of a whole message kept as an attachment. */
const MESSAGE_GUID = "\x07\x03\x02\x00\x00\x00\x00\x00\xc0\x00\x00\x00\x00\x00\x00\x46";
const FILETIME_1970_MS = 11_644_473_600_000;

type Attached = { title?: Uint8Array; data?: Uint8Array; props?: Props };
type Raw = { own: Map<number, Uint8Array>; props: Props; rows: Props[]; attached: Attached[]; isCut: boolean };

/** False when part of the block could not be read. What came before it is already kept. */
function attempt(read: () => void): boolean {
  try {
    read();
    return true;
  } catch (reason) {
    if (reason instanceof RangeError) return false;
    throw reason;
  }
}

function addAttribute(raw: Raw, level: number, id: number, data: Uint8Array) {
  if (level === ATTACHMENT_LEVEL) addToAttachment(raw.attached, id, data);
  else if (id === ATTRIBUTE.props) readProps(new Cursor(data), raw.props);
  else if (id === ATTRIBUTE.recipients) readRows(data, raw.rows);
  else raw.own.set(id, data);
}

function readAttributes(bytes: Uint8Array): Raw {
  const cursor = new Cursor(bytes);
  if (cursor.u32() !== SIGNATURE) throw new MailProblem("This file is named like a winmail.dat but is not one.");
  cursor.u16();
  const raw: Raw = { own: new Map(), props: new Map(), rows: [], attached: [], isCut: false };
  // Zeros or a line end may follow the last attribute; anything else that does not fit was cut.
  while (cursor.left > 0 && !bytes.subarray(cursor.at).every((byte) => byte === 0 || byte === 10 || byte === 13)) {
    const isWhole = attempt(() => {
      const [level] = cursor.take(1);
      if (level !== MESSAGE_LEVEL && level !== ATTACHMENT_LEVEL) throw new RangeError("no such level");
      const id = cursor.u32() & 0xffff;
      const data = cursor.take(cursor.u32());
      // A block that cannot be read to its end is stepped over: the next one starts where it says.
      if (!attempt(() => addAttribute(raw, level, id, data))) raw.isCut = true;
      cursor.u16();
    });
    if (!isWhole) {
      raw.isCut = true;
      break;
    }
  }
  if (raw.attached.length === 0 && raw.props.size === 0 && !raw.own.has(ATTRIBUTE.body) && !raw.own.has(ATTRIBUTE.subject)) {
    throw new MailProblem("This winmail.dat is damaged or incomplete. Ask for it to be sent again.");
  }
  return raw;
}

function addToAttachment(list: Attached[], id: number, data: Uint8Array) {
  if (id === ATTRIBUTE.rendering || list.length === 0) list.push({});
  const current = list[list.length - 1];
  if (id === ATTRIBUTE.title) current.title = data;
  else if (id === ATTRIBUTE.data) current.data = data;
  else if (id === ATTRIBUTE.attached) readProps(new Cursor(data), (current.props = new Map()));
}

function readRows(data: Uint8Array, rows: Props[]) {
  const cursor = new Cursor(data);
  for (let count = cursor.u32(); count > 0; count--) rows.push(readProps(cursor));
}

/** An attachment whose bytes never arrived is not offered as an empty file. */
const hasContent = ({ data, props }: Attached) => data !== undefined || props?.has(0x3701) === true;

function textOf(value: Value | Uint8Array | undefined, label: string): string {
  if (!value) return "";
  const { type, bytes } = value instanceof Uint8Array ? { type: 0x001e, bytes: value } : value;
  return trimNulls(decodeText(bytes, type === 0x001f ? "utf-16le" : label));
}

const numberOf = (value: Value | undefined) => (value && value.bytes.length >= 4 ? viewOf(value.bytes).getUint32(0, true) : undefined);

function filetimeOf(value: Value | undefined): number | null {
  if (!value || value.bytes.length < 8) return null;
  const view = viewOf(value.bytes);
  return (view.getUint32(4, true) * 4294967296 + view.getUint32(0, true)) / 10000 - FILETIME_1970_MS;
}

const personOf = (name: string, address: string): Person => ({ name, address: /^\/o=/i.test(address) && name ? "" : address });

function partOf({ title, data, props }: Attached, i: number, label: string): Part {
  const text = (id: number) => textOf(props?.get(id), label);
  const held = props?.get(0x3701);
  if (held?.type === 0x000d && ascii(held.bytes, 0, 16) === MESSAGE_GUID) {
    const inner = held.bytes.subarray(16);
    return { name: safeName(`${text(0x3001) || "Attached message"}.tnef`, "Attached message.tnef"), type: "application/ms-tnef", size: inner.length, read: () => inner };
  }
  const bytes = data ?? held?.bytes ?? new Uint8Array();
  const name = safeName(text(0x3707) || text(0x3001) || text(0x3704) || textOf(title, label), `attachment-${i + 1}.bin`);
  return { name, type: text(0x370e) || typeOfName(name), size: bytes.length, read: () => bytes, contentId: text(0x3712) || undefined };
}

export function readTnef(bytes: Uint8Array): Mail {
  const { own, props, rows, attached, isCut } = readAttributes(bytes);
  const oem = own.get(ATTRIBUTE.codepage);
  const label = labelOfCodepage(numberOf(props.get(0x3ffd)) ?? (oem && oem.length >= 4 ? viewOf(oem).getUint32(0, true) : undefined));
  const text = (id: number) => textOf(props.get(id), label);
  const packed = props.get(0x1009)?.bytes;
  const rtf = rtfFromCompressed(packed);
  const held = attached.filter(hasContent);
  const html = props.get(0x1013);
  const sent = filetimeOf(props.get(0x0039)) ?? filetimeOf(props.get(0x0e06));
  const kindOfRow = (kind: number) => rows.filter((row) => (numberOf(row.get(0x0c15)) ?? 1) === kind)
    .map((row) => personOf(textOf(row.get(0x3001), label), textOf(row.get(0x39fe), label) || textOf(row.get(0x3003), label)));
  const sender = personOf(text(0x0c1a), text(0x5d01) || text(0x0c1f));
  return {
    ...emptyMail(),
    kind: "tnef",
    subject: text(0x0037) || textOf(own.get(ATTRIBUTE.subject), label),
    from: sender.name || sender.address ? [sender] : [],
    to: kindOfRow(1),
    cc: kindOfRow(2),
    bcc: kindOfRow(3),
    date: sent === null ? null : { at: sent, written: "" },
    html: (html ? textOf(html, labelOfCodepage(numberOf(props.get(0x3fde)))) : rtf?.html) || null,
    text: text(0x1000) || textOf(own.get(ATTRIBUTE.body), label) || rtf?.text || null,
    headers: text(0x007d).split(/\r?\n(?![ \t])/).filter(Boolean),
    parts: held.map((item, i) => partOf(item, i, label)),
    isCut: isCut || (held.length < attached.length) || (Boolean(packed?.length) && !rtf),
  };
}
