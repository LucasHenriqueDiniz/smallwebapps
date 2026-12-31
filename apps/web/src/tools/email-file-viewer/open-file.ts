/** A file, or a message kept inside one, to what the page shows. */
import { LOAD_FAILED } from "@/lib/load-failed";
import { MailProblem, type Mail } from "./model";
import { openMail } from "./open-mail";

/** A .msg or .eml with more in it than this would not be a mail, and a tab has only so much memory. */
const LARGEST_BYTES = 200e6;

export type Entry = { name: string; mail: Mail | null; problem: string };

const problemOf = (reason: unknown) => {
  if (reason instanceof MailProblem) return reason.message;
  if (reason instanceof TypeError && /module|import|fetch/i.test(reason.message)) return LOAD_FAILED;
  return "This file could not be read. It may be damaged.";
};

export async function openEntry(name: string, read: () => Promise<Uint8Array> | Uint8Array, size = 0): Promise<Entry> {
  if (size > LARGEST_BYTES) return { name, mail: null, problem: "This file is over 200 MB, too large to open in a browser tab." };
  try {
    return { name, mail: await openMail(await read(), name), problem: "" };
  } catch (reason) {
    return { name, mail: null, problem: problemOf(reason) };
  }
}
