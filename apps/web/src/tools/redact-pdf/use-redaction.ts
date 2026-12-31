/** The boxes on the pages and the copy made from them. */
import { useRef, useState, type RefObject } from "react";
import type { Place } from "@/components/tools/boxes/box";
import { LOAD_FAILED } from "@/lib/load-failed";
import type { OpenDocument } from "../sign-pdf/open-document";
import { onEveryPage, type Mark } from "./marks";
import type { Redacted } from "./redact";

export type Scope = "boxed" | "all";

const NOT_WRITTEN = "The copy could not be written. Try again with every page turned into a picture. If it fails again, print the PDF to a new file and redact that one.";
const NOT_PASSED = "The copy did not pass the check, so it is not offered. Turn every page into a picture and try again.";

async function make(opened: OpenDocument, marks: readonly Mark[], isEveryPage: boolean, onPage: (done: number, of: number) => void) {
  const [{ redact }, { drawPage }, { runQpdf }, { openPdf }, { OPS }] = await Promise.all([
    import("./redact"), import("./draw-page"), import("@/lib/qpdf"), import("@/lib/open-pdf"), import("pdfjs-dist"),
  ]);
  const job = { source: opened.source, pdf: opened.pdf, name: opened.name, marks, isEveryPage };
  return redact(job, { qpdf: runQpdf, open: openPdf, ops: OPS, onPage, draw: (page, onIt) => drawPage(opened.pdf, page, onIt) });
}

async function whyNot(reason: unknown): Promise<string> {
  const [{ CannotDraw }, { CheckFailed }] = await Promise.all([import("./draw-page"), import("./check")]).catch(() => [null, null] as never);
  if (CannotDraw && reason instanceof CannotDraw) return `${reason.message} No copy was made.`;
  if (CheckFailed && reason instanceof CheckFailed) return NOT_PASSED;
  return CannotDraw ? NOT_WRITTEN : LOAD_FAILED;
}

export function useRedaction(round: RefObject<number>) {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [scope, setScope] = useState<Scope>("boxed");
  const [progress, setProgress] = useState<{ done: number; of: number } | null>(null);
  const [result, setResult] = useState<Redacted | null>(null);
  const [problem, setProblem] = useState("");
  const lastId = useRef(0);
  /** Goes up with every change, so a copy made of what was there before is thrown away. */
  const version = useRef(0);
  const nextId = () => ++lastId.current;

  function change(next: (marks: Mark[]) => Mark[]) {
    version.current++;
    setMarks(next);
    setResult(null);
    setProgress(null);
    setProblem("");
  }

  function reset() {
    change(() => []);
    setSelected(null);
    setScope("boxed");
  }

  function add(page: number, place: Place) {
    const id = nextId();
    change((all) => [...all, { ...place, id, origin: id, page }]);
    setSelected(id);
    return id;
  }

  async function write(opened: OpenDocument) {
    const [file, mine] = [round.current, ++version.current];
    const isLate = () => file !== round.current || mine !== version.current;
    setResult(null);
    setProblem("");
    setProgress({ done: 0, of: opened.pdf.numPages });
    try {
      const made = await make(opened, marks, scope === "all", (done, of) => {
        // Stops the work on a file that was replaced or boxes that moved.
        if (isLate()) throw new Error("late");
        setProgress({ done, of });
      });
      if (!isLate()) setResult(made);
    } catch (reason) {
      const why = await whyNot(reason);
      if (!isLate()) setProblem(why);
    }
    // Also when another file was let go and turned down: this one is still on the screen.
    if (mine === version.current) setProgress(null);
  }

  return {
    marks, selected, setSelected, scope, progress, result, problem, add, reset, write,
    setScope: (next: Scope) => { change((all) => all); setScope(next); },
    update: (mark: Mark) => change((all) => all.map((one) => (one.id === mark.id ? mark : one))),
    remove: (id: number) => { change((all) => all.filter((one) => one.id !== id)); setSelected(null); },
    removeEverywhere: (mark: Mark) => { change((all) => all.filter((one) => one.origin !== mark.origin)); setSelected(null); },
    everyPage: (mark: Mark, pages: number) => change((all) => onEveryPage(all, mark, pages, nextId)),
  };
}

export type Redaction = ReturnType<typeof useRedaction>;
