/** Opening the file on the ant's back, and asking for its password. */
import { useRef, useState } from "react";
import { useTrip } from "@/components/tools/trip/use-trip";
import { LOAD_FAILED } from "@/lib/load-failed";
import { unusablePdf } from "@/lib/pdf-error";
import { openDocument, type OpenDocument } from "../sign-pdf/open-document";

export function useDocument(onFresh: () => void) {
  const [opened, setOpened] = useState<OpenDocument | null>(null);
  const [locked, setLocked] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [problem, setProblem] = useState("");
  const [isTrying, setTrying] = useState(false);
  /** Goes up with every new file, so what was being done to the old one is known to be late. */
  const round = useRef(0);
  const trip = useTrip();

  function show(document: OpenDocument) {
    void opened?.pdf.loadingTask.destroy();
    setLocked(null);
    setOpened(document);
    onFresh();
  }

  async function open(file: File) {
    const mine = ++round.current;
    setError("");
    setProblem("");
    setTrying(false);
    await trip.start(file.name, "Opening the pages");
    try {
      const result = await openDocument(file, "");
      if (mine !== round.current) return;
      if (typeof result === "string" && result !== "locked") {
        setError(unusablePdf[result]);
        return await trip.giveBack();
      }
      await trip.arrive();
      if (result === "locked") {
        setOpened(null);
        setLocked(file);
      } else show(result);
      trip.rest();
    } catch {
      setError(LOAD_FAILED);
      await trip.giveBack();
    }
  }

  async function tryPassword(password: string) {
    const mine = round.current;
    setTrying(true);
    setProblem("");
    try {
      const result = await openDocument(locked!, password);
      if (mine !== round.current) {
        if (typeof result !== "string") void result.pdf.loadingTask.destroy();
        return;
      }
      if (typeof result !== "string") show(result);
      else setProblem(result === "locked" ? "That password does not open it. Capital letters count." : unusablePdf[result]);
    } catch {
      if (mine === round.current) setProblem(LOAD_FAILED);
    }
    setTrying(false);
  }

  const isShown = (opened !== null || locked !== null) && trip.phase === "rest";
  return { opened, locked, error, setError, problem, isTrying, round, trip, isShown, open, tryPassword };
}
