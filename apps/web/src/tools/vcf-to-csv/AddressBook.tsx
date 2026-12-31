import { useDeferredValue, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { ToolError } from "@/components/tools/OcrParts";
import { saveFile } from "@/lib/save-file";
import { ContactTable } from "./ContactTable";
import { DuplicatePanel } from "./DuplicatePanel";
import { findDuplicates } from "./duplicates";
import { joinAll } from "./join";
import type { Opened } from "./open";
import { SAVES } from "./saves";
import { search } from "./search";

/** Enough to fill the screen many times over, and quick to draw. */
const PAGE = 200;
/** So many names of line kinds are enough to say what was left. */
const NAMED = 4;

const count = (number: number, one: string, many = `${one}s`) => `${number.toLocaleString("en-US")} ${number === 1 ? one : many}`;

function leftBehind({ reading: { photos, leftOut }, skipped }: Opened): string[] {
  const names = Object.keys(leftOut).sort((a, b) => leftOut[b] - leftOut[a]);
  const lines = Object.values(leftOut).reduce((sum, one) => sum + one, 0);
  return [
    photos > 0 && `${count(photos, "picture")} of people left out: a table has no room for them.`,
    lines > 0 && `${count(lines, "line")} of other kinds left out (${names.slice(0, NAMED).join(", ")}${names.length > NAMED ? " and more" : ""}).`,
    skipped.length > 0 && `No contact in: ${skipped.join(", ")}.`,
  ].filter((line) => line !== false);
}

export function AddressBook({ opened }: { opened: Opened }) {
  const [isJoined, setJoined] = useState(false);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [error, setError] = useState("");
  const all = opened.reading.contacts;
  const groups = useMemo(() => findDuplicates(all), [all]);
  const contacts = useMemo(() => (isJoined ? joinAll(all, groups) : all), [all, groups, isJoined]);
  const asked = useDeferredValue(query);
  const found = useMemo(() => search(contacts, asked), [contacts, asked]);

  async function save(kind: keyof typeof SAVES) {
    setError("");
    try {
      saveFile(await SAVES[kind](contacts));
    } catch {
      setError("The file could not be made. Reload the page and try again.");
    }
  }

  return (
    <>
      <section data-result className="rounded-2xl bg-white p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="m-0 flex-1 basis-56 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{count(contacts.length, "contact")}</h2>
          <button type="button" className="btn" onClick={() => void save("xlsx")}><Download size={19} aria-hidden="true" />Excel (.xlsx)</button>
          <button type="button" className="btn btn-quiet" onClick={() => void save("csv")}>CSV</button>
          <button type="button" className="btn btn-quiet" onClick={() => void save("outlook")}>Outlook CSV</button>
        </div>
        {leftBehind(opened).map((line) => <p key={line} className="m-0 mt-2 break-words text-slate-600">{line}</p>)}
      </section>

      {error && <ToolError>{error}</ToolError>}

      {groups.length > 0 && <div data-result><DuplicatePanel contacts={all} groups={groups} isJoined={isJoined} onJoin={setJoined} /></div>}

      <section data-result className="rounded-2xl bg-white p-4 sm:p-6">
        <label className="mb-3 block font-semibold">
          Search
          <input
            type="search"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setShown(PAGE); }}
            placeholder="Name, number, email or company"
            className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 font-normal"
          />
        </label>
        <p className="sr-only" role="status">{query && `${count(found.length, "contact")} found`}</p>
        {found.length > 0
          ? <ContactTable contacts={found.slice(0, shown)} />
          : <p className="m-0 text-slate-600">Nobody matches that.</p>}
        {found.length > shown && (
          <button type="button" className="btn btn-quiet mt-3" onClick={() => setShown(shown + PAGE)}>Show more ({(found.length - shown).toLocaleString("en-US")} left)</button>
        )}
      </section>
    </>
  );
}
