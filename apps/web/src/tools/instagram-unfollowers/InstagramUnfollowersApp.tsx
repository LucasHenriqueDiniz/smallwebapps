import { useMemo, useRef, useState } from "react";
import { FlaskConical, History } from "lucide-react";
import { DropZone, FilePicker } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { ZipError } from "@/lib/zip-file";
import { AccountList } from "./AccountList";
import { compare, looksCut, newestIn, type View } from "./compare";
import { missing, readExport, type Export } from "./export";
import { sampleExport, sampleOlder } from "./sample";

const ACCEPT = acceptOf("instagram-unfollowers");

const views: { view: View; title: string; about: string }[] = [
  { view: "one-way", title: "Don't follow you back", about: "You follow them. They do not follow you." },
  { view: "fans", title: "You don't follow back", about: "They follow you. You do not follow them." },
  { view: "mutual", title: "Follow each other", about: "You follow them and they follow you." },
  { view: "pending", title: "Haven't answered", about: "Private accounts you asked to follow that have not said yes." },
  { view: "left", title: "Left you", about: "In the older export and not in the new one. An account that changed its name shows up here too, and again in the list of new ones." },
  { view: "joined", title: "New since then", about: "In the new export and not in the older one." },
];

const whyNot = (reason: unknown) =>
  reason instanceof ZipError ? "This zip is incomplete. Download it from Instagram again." : "This file could not be read. Drop the zip from Instagram as it came.";

export default function InstagramUnfollowersApp() {
  const [now, setNow] = useState<{ name: string; lists: Export } | null>(null);
  const [older, setOlder] = useState<Export | null>(null);
  const [view, setView] = useState<View>("one-way");
  const [error, setError] = useState("");
  const [problem, setProblem] = useState("");
  /** What came so far without both lists. The home page and some phones hand over one file at a time. */
  const waiting = useRef<File[]>([]);
  const trip = useTrip();
  const isShown = now !== null && trip.phase === "rest";
  useLanding(isShown);

  async function open(files: File[]) {
    setError("");
    setProblem("");
    await trip.start(files.length === 1 ? files[0].name : `${files.length} files`, "Looking for the follower lists");
    try {
      const alone = await readExport(files);
      const together = [...waiting.current.filter((old) => files.every(({ name }) => name !== old.name)), ...files];
      const lists = missing(alone) ? await readExport(together) : alone;
      const gap = missing(lists);
      waiting.current = gap ? together : [];
      if (gap) {
        setError(gap);
        return await trip.giveBack();
      }
      await trip.arrive();
      show(files[0].name, lists, null);
      trip.rest();
    } catch (reason) {
      setError(whyNot(reason));
      await trip.giveBack();
    }
  }

  function show(name: string, lists: Export, before: Export | null) {
    setNow({ name, lists });
    setOlder(before);
    setView("one-way");
  }

  async function addOlder(files: File[]) {
    setProblem("");
    try {
      const lists = await readExport(files);
      if (!lists.followers) return setProblem("There is no followers list in that one.");
      if (now && newestIn(lists) > newestIn(now.lists)) return setProblem("That export is newer than the one above. Drop that one at the top, and add the older one here.");
      if (looksCut(lists)) setProblem("Every follow in that export is from one year, so it may be only part of your list, and Left you may be missing people.");
      setOlder(lists);
      setView("left");
    } catch (reason) {
      setProblem(whyNot(reason));
    }
  }

  useHandedFile((file) => void open([file]));
  const found = useMemo(() => (now ? compare(now.lists, older) : {}), [now, older]);
  const current = views.find((one) => one.view === view)!;

  return (
    <>
      <DropZone
        kind="people"
        title="Drop your Instagram export here"
        hint="The zip Instagram sends you, still closed. This page never asks for your password."
        accept={ACCEPT}
        multiple
        onFile={(_, all) => void open(all)}
        trip={trip}
        file={isShown ? now.name : null}
      >
        {!isShown && <button type="button" className="btn btn-quiet" onClick={() => show("Example with made-up accounts", sampleExport, sampleOlder)}><FlaskConical size={19} aria-hidden="true" />See an example</button>}
      </DropZone>

      {error && <ToolError>{error}</ToolError>}

      {isShown && (
        <section data-result className="grid gap-5 rounded-2xl bg-white p-4 sm:p-6">
          {now.lists !== sampleExport && looksCut(now.lists) && (
            <p className="m-0 font-medium text-amber-800">No follow in this file is more than a year old. If your account is older than that, Instagram sent only the last year, and people are missing from these lists. Ask for the export again with the date range set to All time.</p>
          )}
          <div className="follow-tabs" role="group" aria-label="Lists">
            {views.map(({ view: one, title }) => found[one] && (
              <button key={one} type="button" aria-pressed={one === view} onClick={() => setView(one)}><strong>{found[one].length.toLocaleString("en-US")}</strong>{title}</button>
            ))}
          </div>
          <AccountList key={view} title={current.title} about={current.about} accounts={found[view] ?? []} file={`instagram-${view}`} />
          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-slate-50 p-5">
            <p className="m-0 min-w-0 flex-1 basis-64"><strong className="block">Who left you?</strong><span className="text-slate-600">Add an export from some months ago. No old one? Keep this zip for the next time.</span></p>
            <FilePicker accept={ACCEPT} multiple onFile={(_, all) => void addOlder(all)}><History size={19} aria-hidden="true" />{older ? "Choose another older export" : "Add an older export"}</FilePicker>
            {problem && <p role="alert" className="m-0 basis-full font-medium text-red-700">{problem}</p>}
          </div>
        </section>
      )}
    </>
  );
}
