/** Opening the files, one batch at a time on the ant's back, and asking for passwords. */
import { useRef, useState } from "react";
import { useTrip } from "@/components/tools/trip/use-trip";
import { LOAD_FAILED } from "@/lib/load-failed";
import { unusablePdf } from "@/lib/pdf-error";
import { openDocument, type OpenDocument } from "../sign-pdf/open-document";
import { shutFiles } from "./shut";

export type Source = OpenDocument & { id: number };

export function useFiles(onAdded: (sources: Source[]) => void) {
  const [sources, setSources] = useState<ReadonlyMap<number, Source>>(new Map());
  const [locked, setLocked] = useState<readonly File[]>([]);
  const [waiting] = useState(shutFiles);
  const [errors, setErrors] = useState<string[]>([]);
  const [problem, setProblem] = useState("");
  const [isTrying, setTrying] = useState(false);
  const lastId = useRef(0);
  const trip = useTrip();

  function keep(found: OpenDocument[]) {
    const added = found.map((document) => ({ ...document, id: ++lastId.current }));
    setSources((all) => new Map([...all, ...added.map((source) => [source.id, source] as const)]));
    if (added.length > 0) onAdded(added);
  }

  async function add(files: File[]) {
    setErrors([]);
    setProblem("");
    await trip.start(files.length === 1 ? files[0].name : `${files.length} PDFs`, "Opening the pages");
    const found: OpenDocument[] = [];
    const asked: File[] = [];
    const failed: string[] = [];
    try {
      for (const [i, file] of files.entries()) {
        const result = await openDocument(file, "");
        if (result === "locked") asked.push(file);
        else if (typeof result === "string") failed.push(files.length === 1 ? unusablePdf[result] : `${file.name}: ${unusablePdf[result]}`);
        else found.push(result);
        trip.goTo((i + 1) / files.length);
      }
    } catch {
      failed.push(LOAD_FAILED);
    }
    setErrors(failed);
    if (found.length === 0 && asked.length === 0) return trip.giveBack();
    await trip.arrive();
    waiting.add(asked);
    setLocked(waiting.all());
    keep(found);
    trip.rest();
  }

  /** For the first file still shut. An answer about a file that was left out meanwhile is thrown away. */
  async function tryPassword(password: string) {
    const file = locked[0];
    setTrying(true);
    setProblem("");
    const isWanted = () => waiting.all().includes(file);
    try {
      const result = await openDocument(file, password);
      if (typeof result === "string") {
        if (isWanted()) setProblem(result === "locked" ? "That password does not open it. Capital letters count." : unusablePdf[result]);
      } else if (waiting.open(file)) {
        setLocked(waiting.all());
        keep([result]);
      } else await result.pdf.loadingTask.destroy();
    } catch {
      if (isWanted()) setProblem(LOAD_FAILED);
    }
    setTrying(false);
  }

  const skip = () => {
    waiting.leaveOut();
    setLocked(waiting.all());
    setProblem("");
  };

  return { sources, locked, errors, problem, isTrying, trip, add, tryPassword, skip };
}
