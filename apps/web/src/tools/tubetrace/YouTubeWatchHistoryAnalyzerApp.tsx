import { startTransition, useEffect, useRef, useState, type ReactNode } from "react";
import { FilePicker } from "@/components/tools/DropZone";
import { useHandedFile } from "@/lib/use-handed-file";
import { readHistory } from "./read-file";
import { stampEntries, type StampedEntry } from "./recap";
import type { SampleArt } from "./report/art/pictures";
import { ACCEPT, Intake } from "./report/Intake";
import { Report } from "./report/Report";
import "./tubetrace.css";

/** Opens the example straight away; the home page and the guides link to it. */
const EXAMPLE_HASH = "#example";

/** `art` is there only for the example. */
type Open = { name: string; all: StampedEntry[]; note: string | null; art?: SampleArt };

/** Lets the browser paint "Reading your file" before the parser takes the thread. */
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

export default function YouTubeWatchHistoryAnalyzerApp({ peek }: { peek?: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const top = useRef<HTMLDivElement>(null);

  function show(next: Open | null) {
    // A transition: a long history takes a slow phone a second to draw, and the page answers meanwhile.
    startTransition(() => {
      setOpen(next);
      setBusy(null);
      setProgress(null);
    });
    history.replaceState(null, "", next?.art ? EXAMPLE_HASH : window.location.pathname);
    top.current?.scrollIntoView({ block: "start" });
  }

  async function openFile(file: File) {
    setBusy(file.name);
    setError("");
    setOpen(null);
    await nextPaint();
    try {
      const { entries, note } = await readHistory(file, setProgress);
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      show({ name: file.name, all: stampEntries(entries, timeZone), note });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read this file.");
      setBusy(null);
      setProgress(null);
    }
  }

  // Fetched on request: whoever comes with a file has no use for the invented one.
  async function openExample() {
    const [{ SAMPLE_TIME_ZONE, sampleHistory }, { sampleArt }] = await Promise.all([import("./sample"), import("./report/art/sample-scenes")]);
    show({ name: "Example history", all: stampEntries(sampleHistory(), SAMPLE_TIME_ZONE), note: null, art: sampleArt });
  }

  useHandedFile(openFile);
  useEffect(() => {
    const followHash = () => { if (window.location.hash === EXAMPLE_HASH) void openExample(); };
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, []);

  return (
    <div className="tt" ref={top}>
      {open ? (
        <>
          <div className="tt-open">
            {open.art ? <span className="sticker">Example, invented</span> : <strong>{open.name}</strong>}
            <p>{open.art ? "Made-up channels and dates, to show what your own file would look like." : "Read in this tab. Close it and nothing is left."}</p>
            <FilePicker accept={ACCEPT} onFile={openFile}>{open.art ? "Open my file" : "Open another file"}</FilePicker>
            <button type="button" className="btn btn-quiet" onClick={() => show(null)}>Close</button>
          </div>
          {open.note && <p className="tt-alert">{open.note}</p>}
          <Report key={open.name} all={open.all} art={open.art} />
        </>
      ) : (
        <Intake busy={busy} progress={progress} error={error} peek={peek} onFile={openFile} onExample={openExample} />
      )}
    </div>
  );
}
