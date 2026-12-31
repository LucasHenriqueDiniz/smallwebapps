/** Any other qpdf command, on files it can already see. */
import type { default as CreateQpdf } from "@neslinesli93/qpdf-wasm";

type Qpdf = Awaited<ReturnType<typeof CreateQpdf>>;

export const FOLDER = "/in";
export const INPUT = (i: number) => `${FOLDER}/${i}.pdf`;
export const OUTPUT = "/out.pdf";
/** The command finished, with or without complaints about the file. */
const WENT_WELL = new Set([0, 3]);

/** `qpdf` has to be new: it runs once. Null when it could not do what was asked. */
export function run(qpdf: Qpdf, args: readonly string[]): Uint8Array | null {
  return WENT_WELL.has(qpdf.callMain([...args])) ? qpdf.FS.readFile(OUTPUT) : null;
}
