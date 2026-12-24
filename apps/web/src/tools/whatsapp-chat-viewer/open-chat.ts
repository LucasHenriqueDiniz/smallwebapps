import { nameOf, openZip, type ZipEntry } from "@/lib/zip-file";
import { parseChat, titleOf, type Message } from "./parse";

export type Media = Pick<ZipEntry, "size" | "read">;
export type Chat = { title: string; messages: Message[]; media: Map<string, Media> };

/** In the visitor's own country, is it the day or the month that comes first? */
function usualOrder() {
  const [first] = new Intl.DateTimeFormat().formatToParts().filter(({ type }) => type === "day" || type === "month");
  return first?.type === "month" ? "month first" : "day first";
}

/** Null when there is no chat in it. Rejects with a ZipError when the zip is broken. */
export async function openChat(file: File): Promise<Chat | null> {
  const isZip = /\.zip$/i.test(file.name) || file.type === "application/zip";
  const entries = isZip ? await openZip(file) : [];
  const texts = isZip ? entries.filter(({ path }) => /\.txt$/i.test(path)) : [{ path: file.name, size: file.size, read: async (): Promise<Blob> => file }];
  // A chat can have .txt files that people sent in it. The export's own is the one that reads like a chat.
  texts.sort((a, b) => Number(/_chat\.txt$|whatsapp/i.test(b.path)) - Number(/_chat\.txt$|whatsapp/i.test(a.path)));
  for (const { path, read } of texts) {
    const messages = parseChat(await (await read()).text(), usualOrder());
    if (messages.length === 0) continue;
    const media = new Map(entries.map((entry) => [nameOf(entry.path), entry]));
    return { title: titleOf(isZip ? file.name : nameOf(path)), messages, media };
  }
  return null;
}

export type MediaKind = "image" | "video" | "audio" | "document";
const KINDS: [MediaKind, RegExp][] = [
  ["image", /\.(jpe?g|png|webp|gif|heic|avif)$/i],
  ["video", /\.(mp4|mov|webm|3gp)$/i],
  ["audio", /\.(opus|ogg|m4a|mp3|aac|amr|wav)$/i],
];
export const mediaKind = (name: string): MediaKind => KINDS.find(([, extension]) => extension.test(name))?.[0] ?? "document";
