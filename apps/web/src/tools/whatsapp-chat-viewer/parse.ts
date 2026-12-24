/**
 * Reads the text WhatsApp writes when a chat is exported. There is no format to
 * follow: it changes with the phone, its language and its region, and says
 * nowhere which one it is. What every one has is a date and a time at the start
 * of each message.
 */
export type Message = {
  /** The time on the sender's phone, held as if it were UTC so that nothing shifts it. */
  at: number;
  /** Null for what WhatsApp itself says: somebody joined, the group changed its name. */
  from: string | null;
  text: string;
  /** The name of the photo, voice message or document sent with it. */
  file: string | null;
};

/** Marks that turn the direction of the text. WhatsApp puts them around names and dates. */
const MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

const DATE = String.raw`(\d{1,4})\s?([./-])\s?(\d{1,2})\s?\2\s?(\d{1,4})\.?`;
/** A comma, the Arabic one, or a word: "24/12/2026 à 21:41". */
const BETWEEN = String.raw`(?:\s?[,،]|\s+às?)?\s+`;
const TIME = String.raw`(上午|下午|午前|午後|오전|오후)?\s?(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s?([ap]\.?\s?m\.?|ص|م)?`;
const IPHONE = new RegExp(String.raw`^\[${DATE}${BETWEEN}${TIME}\]\s?(.*)$`, "is");
const ANDROID = new RegExp(String.raw`^${DATE}${BETWEEN}${TIME}\s[-–]\s(.*)$`, "is");
const AFTER_NOON = /^(p|م|下午|午後|오후)/i;

type Order = "day first" | "month first";
type Draft = { date: [first: number, second: number, third: number]; hours: number; minutes: number; seconds: number; rest: string; isMarked: boolean };

/** Digits of other alphabets, in the part of the line where the date is. */
const DIGITS = /[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]/g;
/** The last figure of the code is the digit, except in Hindi, where they start at 6. */
const plainDigits = (text: string) => text.replace(DIGITS, (digit) => String(digit >= "\u0966" ? digit.charCodeAt(0) - 0x966 : digit.charCodeAt(0) & 0xf));
const LONGEST_DATE = 48;

function readStart(line: string, shape: RegExp): Draft | null {
  const clean = line.replace(MARKS, "");
  const match = (plainDigits(clean.slice(0, LONGEST_DATE)) + clean.slice(LONGEST_DATE)).match(shape);
  if (!match) return null;
  const [, first, , second, third, before, hours, minutes, seconds = "0", after = "", rest] = match;
  const half = before ?? after;
  const isLate = AFTER_NOON.test(half);
  return {
    date: [Number(first), Number(second), Number(third)],
    hours: half ? (Number(hours) % 12) + (isLate ? 12 : 0) : Number(hours),
    minutes: Number(minutes),
    seconds: Number(seconds),
    // As it was written, with the digits of its own alphabet.
    rest: clean.slice(clean.length - rest.length),
    isMarked: line.includes(": \u200e"),
  };
}

const fullYear = (year: number) => (year < 100 ? 2000 + year : year);

function timeOf({ date: [first, second, third], hours, minutes, seconds }: Draft, order: Order): number {
  if (first > 31) return Date.UTC(first, second - 1, third, hours, minutes, seconds);
  const [day, month] = order === "day first" ? [first, second] : [second, first];
  return Date.UTC(fullYear(third), month - 1, day, hours, minutes, seconds);
}

/**
 * 03/04 is April 3rd or March 4th. A day over 12 settles it. Without one, the
 * right order is the one in which the messages do not jump back in time.
 */
function orderOf(drafts: readonly Draft[], usual: Order): Order {
  if (drafts.some(({ date }) => date[0] > 12 && date[0] <= 31)) return "day first";
  if (drafts.some(({ date }) => date[1] > 12)) return "month first";
  const jumpsBack = (order: Order) => drafts.filter((draft, i) => i > 0 && timeOf(draft, order) < timeOf(drafts[i - 1], order)).length;
  const [byDay, byMonth] = [jumpsBack("day first"), jumpsBack("month first")];
  return byDay === byMonth ? usual : byDay < byMonth ? "day first" : "month first";
}

/** On an iPhone the file is in brackets with a word before it; on Android the word comes after. */
const FILE_IPHONE = /^<[^<>:]+:\s?([^<>]+\.\w{2,5})>\s*/;
/** Only endings that files have: people also write "example.com (the old site)" and "12.50 (cash)". */
const FILE_ANDROID = /^([^\n/\\]{1,200}\.(?:jpe?g|png|webp|gif|heic|avif|mp4|mov|webm|3gp|opus|ogg|m4a|mp3|aac|amr|wav|pdf|docx?|xlsx?|pptx?|txt|csv|rtf|epub|vcf|ics|zip|rar|7z|apk|svg|psd|html?)) \([^()\n]+\)(?:\n|$)/i;

const QUOTED = /"[^"]*"|“[^”]*”|„[^“”]*[“”]|«[^»]*»/g;
/** 'Ana changed the name to "Trip' was cut in the middle of what somebody named. 'João "Jota" Silva' is a name. */
const isCutInQuotes = (text: string) => /["“„«]/.test(text.replace(QUOTED, ""));

function split(rest: string): Pick<Message, "from" | "text" | "file"> {
  const colon = rest.indexOf(": ");
  const bare = rest.endsWith(":") ? rest.length - 1 : -1;
  const end = colon >= 0 ? colon : bare;
  const from = rest.slice(0, Math.max(0, end));
  // 'Ana changed the group name to "Trip: 2026"' has a colon and nobody speaking.
  if (end <= 0 || from.includes("\n") || isCutInQuotes(from)) return { from: null, text: rest, file: null };
  const text = rest.slice(end + 1).trim();
  const file = text.match(FILE_ANDROID) ?? text.match(FILE_IPHONE);
  if (file) return { from, file: file[1].trim(), text: text.slice(file[0].length).trim() };
  // An iPhone puts the words first when a photo was sent with some.
  const last = text.match(/\n?<[^<>:\n]+:\s?([^<>\n]+\.\w{2,5})>$/);
  if (last) return { from, file: last[1].trim(), text: text.slice(0, last.index).trim() };
  return { from, text, file: null };
}

export function parseChat(chat: string, usual: Order = "day first"): Message[] {
  const lines = chat.normalize("NFC").split(/\r\n|\n|\r/);
  // The first message decides. A later one can have a piece of another chat pasted in it.
  const shape = lines.slice(0, 50).map((line) => [IPHONE, ANDROID].find((one) => readStart(line, one))).find(Boolean);
  if (!shape) return [];
  const drafts: Draft[] = [];
  for (const line of lines) {
    const start = readStart(line, shape);
    if (start) drafts.push(start);
    // A message can have line breaks of its own.
    else if (drafts.length > 0) drafts[drafts.length - 1].rest += `\n${line.replace(MARKS, "")}`;
  }
  const order = orderOf(drafts, usual);
  const messages = drafts.map((draft) => ({ at: timeOf(draft, order), ...split(draft.rest.trimEnd()) }));
  return shape === IPHONE ? withoutPosing(messages, drafts) : messages;
}

/**
 * An iPhone signs what WhatsApp says with the name of the chat: "Family: Ana added
 * you". A mark before the words gives it away. Photos have the mark too, so a name
 * is taken for the chat's only when it never wrote or sent anything itself. The
 * first message is always WhatsApp's own, about encryption.
 */
function withoutPosing(messages: Message[], drafts: readonly Draft[]): Message[] {
  const isNote = ({ file }: Message, i: number) => drafts[i].isMarked && !file;
  const people = new Set(messages.flatMap((message, i) => (message.from && !isNote(message, i) ? message.from : [])));
  return messages.map((message, i) => (isNote(message, i) && (i === 0 || !people.has(message.from!)) ? { ...message, from: null } : message));
}

/** Everybody who wrote, the one who wrote most first. */
export function peopleIn(messages: readonly Message[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const { from } of messages) if (from) counts.set(from, (counts.get(from) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

const TITLES = /^(?:whatsapp chat (?:with|-)|conversa do whatsapp com|chat de whatsapp con|whatsapp-chat mit|discussion whatsapp avec|chat whatsapp con)\s+/i;

/** "WhatsApp Chat with Ana.txt" is a chat with Ana. The iPhone names the text _chat.txt and the zip after her. */
export const titleOf = (fileName: string) => fileName.replace(/\.(zip|txt)$/i, "").replace(/ \(\d+\)$/, "").replace(TITLES, "").replace(/^_chat$/, "") || "WhatsApp chat";

/** In a chat of two, the export carries the other one's name. */
export function ownerOf(people: readonly { name: string }[], title: string): string {
  if (people.length !== 2) return "";
  const other = people.findIndex(({ name }) => name === title);
  return other < 0 ? "" : people[1 - other].name;
}
