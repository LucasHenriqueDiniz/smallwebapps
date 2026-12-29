/**
 * Taking the password off a PDF with qpdf, a program made for this, compiled to
 * WebAssembly. It rewrites the file as it is: pages, links, forms and all.
 */
import type { default as CreateQpdf } from "@neslinesli93/qpdf-wasm";

export type Unlocked =
  | { state: "open"; bytes: Uint8Array }
  /** It has a password and this is not it. An empty one was not enough either. */
  | { state: "locked" }
  /** Locked with a certificate or by a shop. No password opens it. */
  | { state: "foreign" }
  | { state: "damaged" };

type Qpdf = Awaited<ReturnType<typeof CreateQpdf>>;

const OUTPUT = "/open.pdf";
/** The command finished, with or without complaints about the file. */
const WENT_WELL = new Set([0, 3]);

/**
 * The ways to say a password to qpdf, to be tried in this order. Until 2008 a PDF
 * kept it in the old Western letters, where "ã" is one byte and not two.
 */
export function waysToSay(password: string): string[][] {
  const letters = Array.from(password, (letter) => letter.codePointAt(0)!);
  const isOldWestern = letters.some((code) => code > 0x7f) && letters.every((code) => code <= 0xff);
  const old = letters.map((code) => code.toString(16).padStart(2, "0")).join("");
  return [[`--password=${password}`], ...(isOldWestern ? [["--password-mode=hex-bytes", `--password=${old}`]] : [])];
}

/**
 * Runs on a file that qpdf can already see at `path`. `qpdf` has to be new: it runs once.
 *
 * `complaints` is what it wrote to `console.error`, the only place where a wrong
 * password and a damaged file are told apart. Both end with the same code.
 */
export function unlock(qpdf: Qpdf, path: string, password: readonly string[], complaints: readonly string[]): Unlocked["state"] {
  if (WENT_WELL.has(qpdf.callMain(["--decrypt", ...password, path, OUTPUT]))) return "open";
  const says = (words: string) => complaints.some((line) => line.includes(words));
  return says("invalid password") ? "locked" : says("unsupported encryption") ? "foreign" : "damaged";
}

export const unlockedBytes = (qpdf: Qpdf) => qpdf.FS.readFile(OUTPUT);
