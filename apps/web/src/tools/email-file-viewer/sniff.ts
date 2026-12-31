/** What a file is, by its first bytes. The name is only a tie breaker. */
import { ascii } from "@/lib/bytes";

export type Format = "eml" | "msg" | "tnef" | "pst" | "mbox" | "other";

const OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const TNEF = [0x78, 0x9f, 0x3e, 0x22];
const KNOWN_HEADER = /^(from|to|cc|subject|date|mime-version|received|content-type|return-path|message-id|delivered-to|thread-topic|x-[\w-]+):/im;
const HEADER_LINE = /^[!-9;-~]+:/;
const HEAD_BYTES = 8192;

const startsWith = (bytes: Uint8Array, magic: number[]) => magic.every((value, i) => bytes[i] === value);

function isHeaderBlock(head: string): boolean {
  const block = head.replace(/^\s+/, "").split(/\r?\n\r?\n/, 1)[0];
  return HEADER_LINE.test(block) && KNOWN_HEADER.test(block);
}

export function formatOf(bytes: Uint8Array, name: string): Format {
  if (startsWith(bytes, OLE)) return "msg";
  if (startsWith(bytes, TNEF)) return "tnef";
  if (ascii(bytes, 0, 4) === "!BDN") return "pst";
  const head = ascii(bytes, 0, Math.min(bytes.length, HEAD_BYTES)).replace(/^\xef\xbb\xbf/, "");
  if (head.startsWith("From ")) {
    // A mailbox holds many messages, each after its own "From " line. A single saved one is just a mail.
    const isBox = /\.mbox$/i.test(name) || /\r?\n\r?\nFrom \S+ .*\d{4}\r?\n/.test(ascii(bytes, 0, bytes.length));
    return isBox ? "mbox" : "eml";
  }
  return isHeaderBlock(head) ? "eml" : "other";
}
