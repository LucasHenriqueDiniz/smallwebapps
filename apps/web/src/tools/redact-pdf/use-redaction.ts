/** The boxes on the pages and the copy made from them. */
import { useRef, useState, type RefObject } from "react";
import type { Place } from "@/components/tools/boxes/box";
import type { Trip } from "@/components/tools/trip/use-trip";
import { LOAD_FAILED } from "@/lib/load-failed";
import type { OpenDocument } from "../sign-pdf/open-document";
import { onEveryPage, type Mark } from "./marks";
import type { Redacted } from "./redact";

const NOT_WRITTEN = "The copy could not be written. Try again. If it fails again, print the PDF to a new file and redact that one.";
const notPassed = (what: string) => `The copy did not pass the check, so it is not offered. The check found ${what}. Print the PDF to a new file and redact that one.`;
const MAKING = "Making the copy";

async function make(opened: OpenDocument, marks: readonly Mark[], onPage: (done: number, of: number) => void) {
  const [{ redact }, { drawPage }] = await Promise.all([import("./redact"), import("./draw-page")]);
  return redact({ pdf: opened.pdf, name: opened.name, marks }, { onPage, draw: (page, onIt) => drawPage(opened.pdf, page, onIt) });
}

async function whyNot(reason: unknown): Promise<string> {
  const [{ CannotDraw }, { CheckFailed }] = await Promise.all([import("./draw-page"), import("./check")]).catch(() => [null, null] as never);
  if (CannotDraw && reason instanceof CannotDraw) return `${reason.message} No copy was made.`;
  if (CheckFailed && reason instanceof CheckFailed) return notPassed(reason.message);
  return CannotDraw ? NOT_WRITTEN : LOAD_FAILED;
}

export function useRedaction(round: RefObject<number>, trip: Trip) {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  /** The write under way, by its version, or 0. */
  const [writing, setWriting] = useState(0);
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
    setProblem("");
  }

  function reset() {
    change(() => []);
    setSelected(null);
    setWriting(0);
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
    const pages = opened.pdf.numPages;
    const drawing = (done: number) => (done < pages ? `Drawing page ${done + 1} of ${pages}` : "Checking the copy");
    setResult(null);
    setProblem("");
    setWriting(mine);
    await trip.start(opened.name, MAKING);
    try {
      trip.goTo(0, drawing(0));
      // The last step of the walk is for writing the file and checking it.
      const made = await make(opened, marks, (done) => {
        // Stops the work when it was called off or the file was replaced.
        if (isLate()) throw new Error("late");
        trip.goTo(done / (pages + 1), drawing(done));
      });
      // Called off: the ant may be carrying something else by now.
      if (isLate()) return;
      await trip.arrive();
      if (file !== round.current) return;
      if (mine === version.current) setResult(made);
      trip.rest();
    } catch (reason) {
      const why = await whyNot(reason);
      if (isLate()) return;
      setProblem(why);
      await trip.giveBack();
    } finally {
      setWriting((now) => (now === mine ? 0 : now));
    }
  }

  function stop() {
    version.current++;
    setWriting(0);
    trip.rest();
  }

  return {
    marks, selected, setSelected, isWriting: writing !== 0, result, problem, add, reset, write, stop,
    update: (mark: Mark) => change((all) => all.map((one) => (one.id === mark.id ? mark : one))),
    remove: (id: number) => { change((all) => all.filter((one) => one.id !== id)); setSelected(null); },
    removeEverywhere: (mark: Mark) => { change((all) => all.filter((one) => one.origin !== mark.origin)); setSelected(null); },
    everyPage: (mark: Mark, pages: number) => change((all) => onEveryPage(all, mark, pages, nextId)),
  };
}

export type Redaction = ReturnType<typeof useRedaction>;
