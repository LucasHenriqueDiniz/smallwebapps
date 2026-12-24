/**
 * Taking the password off a PDF with qpdf, a program made for this, compiled to
 * WebAssembly. It rewrites the file as it is: pages, links, forms and all.
 */
import type { default as CreateQpdf } from "@neslinesli93/qpdf-wasm";

export type Unlocked =
  | { state: "open"; bytes: Uint8Array }
  /** It has a password and this is not it. An empty one was not enough either. */
  | { state: "locked" }
  | { state: "damaged" };

type Qpdf = Awaited<ReturnType<typeof CreateQpdf>>;

const OUTPUT = "/open.pdf";
/** The command finished, with or without complaints about the file. */
const WENT_WELL = new Set([0, 3]);

/**
 * Runs on a file that qpdf can already see at `path`. `qpdf` has to be new: it runs once.
 *
 * `complaints` is what it wrote to `console.error`, the only place where a wrong
 * password and a damaged file are told apart. Both end with the same code.
 */
export function unlock(qpdf: Qpdf, path: string, password: string, complaints: readonly string[]): Unlocked["state"] {
  if (WENT_WELL.has(qpdf.callMain(["--decrypt", `--password=${password}`, path, OUTPUT]))) return "open";
  return complaints.some((line) => line.includes("invalid password")) ? "locked" : "damaged";
}

export const unlockedBytes = (qpdf: Qpdf) => qpdf.FS.readFile(OUTPUT);
