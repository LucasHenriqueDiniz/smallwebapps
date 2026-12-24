import { endingOf } from "@/lib/file-kind";
import { nameOf, openZip } from "@/lib/zip-file";
import { parseChat, titleOf, type Message } from "./parse";

export type Media = { size: number; read: () => Promise<Blob> };
export type Chat = { title: string; messages: Message[]; media: Map<string, Media> };

/** In the visitor's own country, is it the day or the month that comes first? */
function usualOrder() {
  const [first] = new Intl.DateTimeFormat().formatToParts().filter(({ type }) => type === "day" || type === "month");
  return first?.type === "month" ? "month first" : "day first";
}

type Entry = Media & { name: string; title: string };

/** What is inside a zip, or the files as they are: some phones send the text and the photos loose. */
async function entriesOf(files: readonly File[]): Promise<Entry[]> {
  const lists = await Promise.all(files.map(async (file): Promise<Entry[]> => {
    if (endingOf(file) !== "zip") return [{ name: file.name, title: file.name, size: file.size, read: async () => file }];
    return (await openZip(file)).map(({ path, size, read }) => ({ name: nameOf(path), title: file.name, size, read }));
  }));
  return lists.flat();
}

const looksExported = ({ name }: Entry) => Number(/^_chat\.txt$|whatsapp/i.test(name));

/** Null when there is no chat in them. Rejects with a ZipError when a zip is broken. */
export async function openChat(files: readonly File[]): Promise<Chat | null> {
  const entries = await entriesOf(files);
  // People also send each other .txt files. The export's own is the one that reads like a chat.
  const texts = entries.filter(({ name }) => /\.txt$/i.test(name)).sort((a, b) => looksExported(b) - looksExported(a));
  for (const { title, read } of texts) {
    const messages = parseChat(await (await read()).text(), usualOrder());
    // A Mac takes the accents of a file name apart, and the chat has them whole.
    if (messages.length > 0) return { title: titleOf(title), messages, media: new Map(entries.map((entry) => [entry.name.normalize("NFC"), entry])) };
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

/** A photo that is really a web page stays a broken photo when it is opened in a tab. */
export const asPicture = (blob: Blob, name: string) => new Blob([blob], { type: `image/${name.split(".").pop()!.toLowerCase().replace("jpg", "jpeg")}` });
