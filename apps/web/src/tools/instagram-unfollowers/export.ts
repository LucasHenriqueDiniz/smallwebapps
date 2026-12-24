/** Reads the follower lists out of the export Instagram gives, in JSON or in HTML. */
import { endingOf } from "@/lib/file-kind";
import { nameOf, openZip } from "@/lib/zip-file";

/** An account in a list, and when the follow or the request happened, in milliseconds. */
export type Account = { name: string; since: number | null };
export type ListName = "followers" | "following" | "pending";
export type Export = Partial<Record<ListName, Account[]>>;

/** A large list comes in numbered parts. */
const FILES: [ListName, RegExp][] = [
  ["followers", /^followers(_\d+)?\.(json|html?)$/i],
  ["following", /^following(_\d+)?\.(json|html?)$/i],
  ["pending", /^pending_follow_requests(_\d+)?\.(json|html?)$/i],
];
const listIn = (path: string) => FILES.find(([, name]) => name.test(nameOf(path)))?.[0];

type RawEntry = { title?: unknown; string_list_data?: { href?: unknown; value?: unknown; timestamp?: unknown }[] };

const PROFILE = /instagram\.com\/(?:_u\/)?([\w.]+)/i;
const isName = (text: unknown): text is string => typeof text === "string" && /^[\w.]+$/.test(text);

/** The name has been in three places over the years, and the link always has it. */
function accountOf({ title, string_list_data: [data] = [] }: RawEntry): Account | null {
  const inLink = typeof data?.href === "string" ? data.href.match(PROFILE)?.[1] : undefined;
  const name = [data?.value, title, inLink].find(isName);
  if (!name) return null;
  return { name: name.toLowerCase(), since: typeof data?.timestamp === "number" && data.timestamp > 0 ? data.timestamp * 1000 : null };
}

/** Followers come as a bare list and the others inside a named one. */
export function readJson(text: string): Account[] {
  const parsed: unknown = JSON.parse(text);
  const lists = Array.isArray(parsed) ? [parsed] : Object.values(parsed ?? {}).filter(Array.isArray);
  return lists.flat().flatMap((entry: RawEntry | null) => (entry && accountOf(entry)) || []);
}

const LINK = /<a\b[^>]*href="[^"]*instagram\.com\/(?:_u\/)?([\w.]+)\/?"[^>]*>/gi;
const DATE = /<div>([A-Z][a-z]{2} \d{1,2}, \d{4},? \d{1,2}:\d{2}(?::\d{2})?\s?[ap]m)<\/div>/i;

/** Each account is a link with its date after it. */
export function readHtml(html: string): Account[] {
  const links = [...html.matchAll(LINK)];
  return links.map((link, i) => {
    const after = html.slice(link.index, links[i + 1]?.index).match(DATE)?.[1];
    const since = after ? Date.parse(after.replace(/\u202f/g, " ")) : NaN;
    return { name: link[1].toLowerCase(), since: Number.isNaN(since) ? null : since };
  });
}

type Part = { path: string; text: () => Promise<string> };

async function partsOf(file: File): Promise<Part[]> {
  if (endingOf(file) !== "zip") return [{ path: file.name, text: () => file.text() }];
  return (await openZip(file)).map(({ path, read }) => ({ path, text: async () => (await read()).text() }));
}

/** Takes the zip, its parts when Instagram made several, or the files from inside it. */
export async function readExport(files: readonly File[]): Promise<Export> {
  const found: Export = {};
  for (const file of files) {
    for (const { path, text } of await partsOf(file)) {
      const list = listIn(path);
      if (!list) continue;
      const content = await text();
      (found[list] ??= []).push(...(/\.json$/i.test(path) ? readJson(content) : readHtml(content)));
    }
  }
  for (const list of Object.keys(found) as ListName[]) found[list] = [...new Map(found[list]!.map((account) => [account.name, account])).values()];
  return found;
}

/** What to ask for when a list is not there. Empty when both are. */
export function missing({ followers, following, pending }: Export): string {
  if (followers && following) return "";
  if (followers) return "Your followers are in. Now drop the file called following too, or the whole zip.";
  if (following) return "The accounts you follow are in. Now drop every file whose name starts with followers, all at once, or the whole zip.";
  if (pending) return "The requests nobody answered are in. Now drop the followers and following files too, or the whole zip.";
  return "There is no follower list in this file. Ask Instagram for the export again and pick Followers and following.";
}
