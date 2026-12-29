import { unusablePdf } from "@/lib/pdf-error";
import { isEncrypted, isPdf, unlockPdf } from "@/lib/qpdf";

export type Entry = {
  file: File;
  /**
   * `open`: here is the copy. `free`: it never had a password. `locked`: it wants
   * one and has not been given the right one yet.
   */
  state: "open" | "free" | "locked" | keyof typeof unusablePdf;
  copy: File | null;
};

/** Tries one password on one file. An empty one opens a PDF that only forbids printing or copying. */
export async function openFile(file: File, password: string): Promise<Entry> {
  const bytes = await file.arrayBuffer().then((buffer) => new Uint8Array(buffer), () => null);
  if (!bytes) return { file, state: "unreadable", copy: null };
  if (!isPdf(bytes)) return { file, state: "not-a-pdf", copy: null };
  if (!isEncrypted(bytes)) return { file, state: "free", copy: null };
  const result = await unlockPdf(file, password);
  if (result.state !== "open") return { file, state: result.state, copy: null };
  const name = `${file.name.replace(/\.pdf$/i, "") || "document"}-unlocked.pdf`;
  return { file, state: "open", copy: new File([result.bytes as BlobPart], name, { type: "application/pdf" }) };
}

export const messages: Record<Entry["state"], string> = {
  open: "The copy opens without a password.",
  free: "This one had no password. There is nothing to do.",
  locked: "Waiting for its password.",
  ...unusablePdf,
};

/** What the page says after looking at everything that came in. */
export function headline(entries: readonly Entry[]): string {
  const count = (state: Entry["state"]) => entries.filter((entry) => entry.state === state).length;
  const [open, locked, free] = [count("open"), count("locked"), count("free")];
  if (entries.length === 1) return open ? "Your PDF is open" : locked ? "This PDF has a password" : free ? "This PDF had no password" : "This file could not be opened";
  if (locked) return `${locked} of ${entries.length} PDFs ${locked === 1 ? "needs a password" : "need a password"}`;
  return open ? `${open} of ${entries.length} PDFs are open now` : "None of these had a password to take off";
}

export function wrongPassword(tried: readonly Entry[]): string {
  const locked = tried.filter(({ state }) => state === "locked");
  if (locked.length === 0) return "";
  return locked.length === 1 && tried.length === 1 ? "That password does not open it. Capital letters count." : `That password did not open ${locked.length === 1 ? locked[0].file.name : `${locked.length} of them`}. Try the next one.`;
}
