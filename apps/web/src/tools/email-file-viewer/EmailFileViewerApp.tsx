import { useRef, useState } from "react";
import { MailWarning } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { openEntry, type Entry } from "./open-file";
import { Reader } from "./Reader";
import "./mail.css";

export default function EmailFileViewerApp() {
  const [opened, setOpened] = useState<{ entries: Entry[]; number: number } | null>(null);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState("");
  const trip = useTrip();
  const isShown = opened !== null && trip.phase === "rest";
  /** Goes up with every new set of files, so an answer about the old ones is known to be late. */
  const round = useRef(0);
  useLanding(isShown);

  async function open(files: File[]) {
    const mine = ++round.current;
    setError("");
    await trip.start(files.length === 1 ? files[0].name : `${files.length} files`, "Opening the envelope");
    const entries: Entry[] = [];
    for (const file of files) {
      entries.push(await openEntry(file.name, async () => new Uint8Array(await file.arrayBuffer()), file.size));
      if (mine !== round.current) return;
      trip.goTo(entries.length / files.length);
    }
    const good = entries.findIndex(({ mail }) => mail);
    if (good < 0) {
      setError(files.length === 1 ? entries[0].problem : entries.map(({ name, problem }) => `${name}: ${problem}`).join(" "));
      return trip.giveBack();
    }
    await trip.arrive();
    if (mine !== round.current) return;
    setOpened({ entries, number: mine });
    setSelected(good);
    trip.rest();
  }

  useHandedFile((file) => void open([file]));
  const entries = opened?.entries ?? [];
  const current = entries[selected];

  return (
    <>
      <DropZone
        kind="envelope"
        title="Drop a .msg, .eml or winmail.dat here"
        hint="One or many. The message and its attachments open in this tab."
        accept={acceptOf("email-file-viewer")}
        multiple
        onFile={(_, all) => void open(all)}
        trip={trip}
        file={isShown ? (entries.length === 1 ? entries[0].name : `${entries.length} files`) : null}
      />

      {error && <ToolError>{error}</ToolError>}

      {isShown && (
        <section className={entries.length > 1 ? "mail-view has-list" : "mail-view"} aria-label="Opened email">
          {entries.length > 1 && (
            <ul data-result className="mail-list" aria-label="Your files">
              {entries.map((entry, i) => (
                <li key={i}>
                  <button type="button" aria-current={i === selected || undefined} onClick={() => setSelected(i)}>
                    <strong>{entry.mail ? entry.mail.subject || "(no subject)" : <><MailWarning size={17} aria-hidden="true" />Will not open</>}</strong>
                    <span>{entry.mail?.from[0]?.name || entry.mail?.from[0]?.address || entry.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {current.mail
            ? <Reader key={`${opened.number}-${selected}`} mail={current.mail} />
            : <ToolError>{current.name}: {current.problem}</ToolError>}
        </section>
      )}
    </>
  );
}
