import { useDeferredValue, useMemo, useState } from "react";
import { FlaskConical, Search } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { ZipError } from "@/lib/zip-file";
import { Conversation } from "./Conversation";
import { openChat, type Chat } from "./open-chat";
import { ownerOf, peopleIn } from "./parse";
import { sampleChat } from "./sample";
import { foldAll } from "./search";
import { SavePanel } from "./SavePanel";
import { SearchResults } from "./SearchResults";
import { dayValue, shortDay } from "./when";
import "./chat.css";

const COLORS = 6;
const MOST_NAMED = 4;

export default function WhatsappChatViewerApp() {
  const [chat, setChat] = useState<{ name: string; opened: Chat; number: number } | null>(null);
  const [error, setError] = useState("");
  const trip = useTrip();
  const isShown = chat !== null && trip.phase === "rest";
  useLanding(isShown);

  const show = (name: string, opened: Chat) => setChat((before) => ({ name, opened, number: (before?.number ?? 0) + 1 }));

  async function open(files: File[]) {
    setError("");
    const name = files.length === 1 ? files[0].name : `${files.length} files`;
    await trip.start(name, "Reading the messages");
    try {
      const opened = await openChat(files);
      if (!opened) {
        setError("There is no WhatsApp chat in this file. Drop the .zip or .txt that Export chat gives you.");
        return await trip.giveBack();
      }
      await trip.arrive();
      show(name, opened);
      trip.rest();
    } catch (reason) {
      setError(reason instanceof ZipError ? "This zip is incomplete or has a password. Export the chat again." : "This file could not be read.");
      await trip.giveBack();
    }
  }

  useHandedFile((file) => void open([file]));

  return (
    <>
      <DropZone
        kind="chat"
        title="Drop an exported chat here"
        hint="The .zip or .txt from Export chat. If the photos came loose beside it, pick them all together."
        accept={`${acceptOf("whatsapp-chat-viewer")},text/plain,image/*,audio/*,video/*`}
        multiple
        onFile={(_, all) => void open(all)}
        trip={trip}
        file={isShown ? chat.name : null}
      >
        {!isShown && <button type="button" className="btn btn-quiet" onClick={() => show("Example, a made-up chat", sampleChat())}><FlaskConical size={19} aria-hidden="true" />See an example</button>}
      </DropZone>
      {error && <ToolError>{error}</ToolError>}
      {isShown && <Reader key={chat.number} chat={chat.opened} />}
    </>
  );
}

function Reader({ chat }: { chat: Chat }) {
  const { messages, title } = chat;
  const people = useMemo(() => peopleIn(messages), [messages]);
  const colors = useMemo(() => new Map(people.map(({ name }, i) => [name, i % COLORS])), [people]);
  const [owner, setOwner] = useState(() => ownerOf(people, title));
  const [search, setSearch] = useState("");
  const wanted = useDeferredValue(search);
  const isSearching = wanted.trim() !== "";
  /** Folding a long chat takes a moment, so it waits for the first search. */
  const [hasSearched, setSearched] = useState(false);
  if (isSearching && !hasSearched) setSearched(true);
  const texts = useMemo(() => (hasSearched ? foldAll(messages) : []), [messages, hasSearched]);
  const [goal, setGoal] = useState<{ index: number; isFound: boolean } | null>(null);
  const [first, last] = [messages[0].at, messages[messages.length - 1].at];

  function goToDay(day: string) {
    if (!day) return;
    const index = messages.findIndex(({ at }) => dayValue(at) >= day);
    setGoal({ index: index < 0 ? messages.length - 1 : index, isFound: false });
    setSearch("");
  }

  return (
    <section data-result className="chat">
      <header>
        <h2>{title}</h2>
        <p>{messages.length.toLocaleString("en-US")} messages, {shortDay(first)} to {shortDay(last)}</p>
        <ul aria-label="Who wrote">
          {people.slice(0, MOST_NAMED).map(({ name, count }) => <li key={name}><strong className={`who-${colors.get(name)}`}>{name}</strong> {count.toLocaleString("en-US")}</li>)}
          {people.length > MOST_NAMED && <li>and {people.length - MOST_NAMED} more</li>}
        </ul>
      </header>
      <div className="chat-tools">
        <label className="chat-search">
          <Search size={19} aria-hidden="true" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the messages" aria-label="Search the messages" />
        </label>
        <label>Go to<input type="date" min={dayValue(first)} max={dayValue(last)} onChange={(event) => goToDay(event.target.value)} /></label>
        <label>You are
          <select value={owner} onChange={(event) => setOwner(event.target.value)}>
            <option value="">Nobody here</option>
            {people.map(({ name }) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      {isSearching
        ? <SearchResults messages={messages} texts={texts} search={wanted} onPick={(index) => { setGoal({ index, isFound: true }); setSearch(""); }} />
        : <Conversation key={goal ? `${goal.index}${goal.isFound}` : "start"} chat={chat} owner={owner} colorOf={(name) => colors.get(name) ?? 0} goal={goal} />}
      <SavePanel chat={chat} />
    </section>
  );
}
