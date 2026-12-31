/** Writing the new file, looking at it and handing it over. */
import { useState } from "react";
import { readableSize } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import type { Sheet } from "./pages";
import type { Source } from "./use-files";
import { arrangedName, writing } from "./write";

const NOT_WRITTEN = "The new PDF could not be written. Try again. If it fails again, one of the files is too damaged or too large for this browser.";

async function write(list: readonly Sheet[], sources: ReadonlyMap<number, Source>): Promise<File> {
  const [{ runQpdf }, { openPdf }, { readyToJoin }] = await Promise.all([import("@/lib/qpdf"), import("@/lib/open-pdf"), import("./destinations")]);
  const { sources: used, args } = writing(list);
  const bytes = await runQpdf(await readyToJoin(used.map((id) => sources.get(id)!.source)), args);
  // Opened once before it is handed over: qpdf can finish with a damaged page left out.
  const made = await openPdf(bytes.slice());
  const pages = made.numPages;
  await made.loadingTask.destroy();
  if (pages !== list.length) throw new Error("pages missing");
  return new File([bytes as BlobPart], arrangedName(list, new Map([...sources].map(([id, { name }]) => [id, name]))), { type: "application/pdf" });
}

export function useSaving() {
  const [isWriting, setWriting] = useState(false);
  /** What was saved, and of which order: it is old news once the order changes. */
  const [saved, setSaved] = useState<{ list: readonly Sheet[]; said: string } | null>(null);
  const [problem, setProblem] = useState("");

  async function save(list: readonly Sheet[], sources: ReadonlyMap<number, Source>) {
    setWriting(true);
    setSaved(null);
    setProblem("");
    try {
      const file = await write(list, sources);
      saveFile(file);
      setSaved({ list, said: `Saved as ${file.name}, ${readableSize(file.size)}. Your files have not changed.` });
    } catch {
      setProblem(NOT_WRITTEN);
    }
    setWriting(false);
  }

  return { isWriting, saved, problem, save };
}
