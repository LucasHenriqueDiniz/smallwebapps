import { useRef, useState } from "react";
import { Check, Download, FileX2, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { PasswordForm } from "@/components/tools/pdf/PasswordForm";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf, readableSize } from "@/lib/file-kind";
import { LOAD_FAILED } from "@/lib/load-failed";
import { saveFile } from "@/lib/save-file";
import { useHandedFile } from "@/lib/use-handed-file";
import { zipFiles } from "@/lib/zip-files";
import { headline, messages, openFile, wrongPassword, type Entry } from "./open-file";

const icons = { open: LockKeyholeOpen, free: Check, locked: LockKeyhole, damaged: FileX2, foreign: FileX2, "not-a-pdf": FileX2, unreadable: FileX2 };
const isUsable = ({ state }: Entry) => ["open", "free", "locked"].includes(state);

export default function UnlockPdfApp() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [problem, setProblem] = useState("");
  const [isTrying, setTrying] = useState(false);
  /** Goes up with every new set of files, so an answer about the old ones is known to be late. */
  const round = useRef(0);
  const trip = useTrip();
  const isShown = entries.length > 0 && trip.phase === "rest";
  useLanding(isShown);

  async function open(files: File[]) {
    setError("");
    setProblem("");
    round.current++;
    await trip.start(files.length === 1 ? files[0].name : `${files.length} PDFs`, "Looking at the lock");
    const found: Entry[] = [];
    try {
      for (const file of files) {
        found.push(await openFile(file, ""));
        trip.goTo(found.length / files.length);
      }
    } catch {
      setError(LOAD_FAILED);
      return trip.giveBack();
    }
    if (!found.some(isUsable)) {
      setError(files.length === 1 ? messages[found[0].state] : "None of these files is a PDF that can be opened.");
      return trip.giveBack();
    }
    await trip.arrive();
    setEntries(found);
    trip.rest();
  }

  /** One password for every file still shut: statements from one bank usually share it. */
  async function tryPassword(password: string) {
    const mine = round.current;
    setTrying(true);
    setProblem("");
    try {
      const tried: Entry[] = [];
      const next: Entry[] = [];
      for (const entry of entries) {
        const result = entry.state === "locked" ? await openFile(entry.file, password) : entry;
        if (entry.state === "locked") tried.push(result);
        next.push(result);
      }
      if (mine !== round.current) return setTrying(false);
      setEntries(next);
      setProblem(wrongPassword(tried));
    } catch {
      if (mine === round.current) setProblem(LOAD_FAILED);
    }
    setTrying(false);
  }

  useHandedFile((file) => void open([file]));
  const copies = entries.flatMap(({ copy }) => copy ?? []);
  const isWaiting = entries.some(({ state }) => state === "locked");

  async function saveAll() {
    if (copies.length === 1) return saveFile(copies[0]);
    try {
      saveFile(await zipFiles(copies, "unlocked-pdfs.zip"));
    } catch {
      setError("The zip could not be made. Download the PDFs one by one.");
    }
  }

  return (
    <>
      <DropZone
        kind="locked"
        title="Drop your locked PDFs here"
        hint="One or many. You type the password once, and get copies that open without it."
        accept={acceptOf("unlock-pdf")}
        multiple
        onFile={(_, all) => void open(all)}
        trip={trip}
        file={isShown ? (entries.length === 1 ? entries[0].file.name : `${entries.length} PDFs`) : null}
      />

      {error && <ToolError>{error}</ToolError>}

      {isShown && (
        <section data-result className="grid gap-5 rounded-2xl bg-white p-6">
          {isWaiting && (
            <PasswordForm title={headline(entries)} problem={problem} action={entries.length > 1 ? "Open them" : "Open it"} isBusy={isTrying} onPassword={(password) => void tryPassword(password)} />
          )}
          {(!isWaiting || copies.length > 0) && (
            <div className="flex flex-wrap items-center gap-4">
              {!isWaiting && <h2 className="m-0 flex-1 basis-64 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }} role="status">{headline(entries)}</h2>}
              {copies.length > 0 && <button type="button" className={isWaiting ? "btn btn-quiet" : "btn"} onClick={() => void saveAll()}><Download size={19} aria-hidden="true" />{copies.length === 1 ? "Download the open copy" : `Download ${copies.length} in a zip`}</button>}
            </div>
          )}
          {(entries.length > 1 || !isWaiting) && (
            <ul className="m-0 grid list-none gap-3 p-0">
              {entries.map((entry, i) => <EntryRow key={i} entry={entry} canSave={entries.length > 1} />)}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

function EntryRow({ entry: { file, state, copy }, canSave }: { entry: Entry; canSave: boolean }) {
  const Icon = icons[state];
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl bg-slate-50 p-4">
      <span className="icon-tile"><Icon size={22} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="m-0 break-words font-semibold">{file.name}</p>
        <p className="m-0 text-slate-600">{messages[state]} {readableSize((copy ?? file).size)}.</p>
      </div>
      {copy && canSave && <button type="button" className="btn btn-quiet" onClick={() => saveFile(copy)} aria-label={`Download ${copy.name}`}><Download size={19} aria-hidden="true" />Download</button>}
    </li>
  );
}
