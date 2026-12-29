import { startTransition, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Ant } from "@/components/site/Ant";
import { FilePicker } from "@/components/tools/DropZone";
import { land } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { useHandedFile } from "@/lib/use-handed-file";
import { readHistory } from "./read-file";
import { stampEntries, stamperFor, type StampedEntry } from "./recap";
import type { PictureOf } from "./report/art/pictures";
import { ACCEPT, Intake } from "./report/Intake";
import { Report } from "./report/Report";
import { inTurns, piecesOf, type OnProgress } from "./turns";
import "./tubetrace.css";

/** Opens the example straight away; the home page and the guides link to it. */
const EXAMPLE_HASH = "#example";

type Open = { name: string; all: StampedEntry[]; note: string | null; isExample: boolean; pictureOf?: PictureOf };

/** How much of the work is over once the file is read. The rest is putting every view on the calendar. */
const READ = 0.8;

async function openHistory(file: File, onProgress: OnProgress): Promise<Open> {
  const { entries, note } = await readHistory(file, (share) => onProgress(share * READ));
  const stamp = stamperFor(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const all: StampedEntry[] = [];
  await inTurns(piecesOf(entries), (piece) => { for (const entry of piece) all.push(stamp(entry)); }, (share) => onProgress(READ + share * (1 - READ)));
  return { name: file.name, all, note, isExample: false };
}

export default function YouTubeWatchHistoryAnalyzerApp({ peek }: { peek?: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);
  const [error, setError] = useState("");
  const trip = useTrip();
  const top = useRef<HTMLDivElement>(null);
  const isOpening = useRef(false);

  function show(next: Open | null) {
    // A transition: a long history takes a slow phone a second to draw, and the page answers meanwhile.
    startTransition(() => {
      setOpen(next);
      trip.rest();
    });
    history.replaceState(null, "", next?.isExample ? EXAMPLE_HASH : window.location.pathname);
  }

  // The report is in place before the first frame that shows it: scrolled to, then flown to.
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    if (!open && !wasOpen.current) return;
    wasOpen.current = open !== null;
    if (!top.current || trip.phase !== "rest") return;
    top.current.scrollIntoView({ block: "start", behavior: "instant" });
    // The button that was pressed is gone. Without this the keyboard starts over from the top of the page.
    if (document.activeElement === document.body) top.current.focus({ preventScroll: true });
    if (open) land(top.current.querySelectorAll<HTMLElement>(".tt-wall li"));
  }, [open]);

  /** One at a time: the link to the example stays in reach while a file is being read. */
  async function openWith(read: () => Promise<Open>, whyNot: (reason: unknown) => string, ...carried: Parameters<typeof trip.start>) {
    if (isOpening.current) return;
    isOpening.current = true;
    setError("");
    setOpen(null);
    await trip.start(...carried);
    try {
      show(await read());
    } catch (reason) {
      setError(whyNot(reason));
      await trip.giveBack();
    }
    isOpening.current = false;
  }

  const openFile = (file: File) => openWith(async () => {
    const next = await openHistory(file, trip.goTo);
    await trip.arrive("Drawing your years");
    return next;
  }, (reason) => (reason instanceof Error ? reason.message : "Could not read this file."), file.name);

  // Fetched on request: whoever comes with a file has no use for the example.
  const openExample = () => openWith(async () => {
    const [{ SAMPLE_TIME_ZONE, sampleHistory, samplePicture }] = await Promise.all([import("./sample"), trip.arrive()]);
    return { name: "Example history", all: stampEntries(sampleHistory(), SAMPLE_TIME_ZONE), note: null, isExample: true, pictureOf: samplePicture };
  }, () => "The example could not be loaded. Check the connection and try again.", "Example history", "Opening the example");

  useHandedFile(openFile);
  useEffect(() => {
    const followHash = () => { if (window.location.hash === EXAMPLE_HASH) void openExample(); };
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, []);

  return (
    <div className="tt" ref={top} tabIndex={-1}>
      {open ? (
        <>
          <div className="tt-open" data-ant="cheer">
            <Ant size={52} load="tube" />
            {open.isExample ? <span className="sticker">Example</span> : <strong>{open.name}</strong>}
            <p>{open.isExample ? "The channels and the videos are real, the person who watched them is made up. None of the channels has anything to do with this site." : "Read in this tab. Close it and nothing is left."}</p>
            <FilePicker accept={ACCEPT} onFile={openFile}>{open.isExample ? "Open my file" : "Open another file"}</FilePicker>
            <button type="button" className="btn btn-quiet" onClick={() => show(null)}>Close</button>
          </div>
          {open.note && <p className="tt-alert">{open.note}</p>}
          <Report key={open.name} all={open.all} isExample={open.isExample} pictureOf={open.pictureOf} />
        </>
      ) : (
        <Intake trip={trip} error={error} peek={peek} onFile={openFile} onExample={openExample} />
      )}
    </div>
  );
}
