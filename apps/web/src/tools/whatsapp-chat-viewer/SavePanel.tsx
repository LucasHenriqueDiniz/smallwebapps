import { useMemo, useRef, useState } from "react";
import { FileSpreadsheet, Printer } from "lucide-react";
import { asText, toCsv } from "@/lib/csv";
import { saveFile } from "@/lib/save-file";
import { mediaKind, type Chat } from "./open-chat";
import { PrintedChat, type PrintJob } from "./PrintedChat";
import { clock, dayValue } from "./when";

/** A rough count, to know before the print window opens. */
const MESSAGES_ON_A_PAGE = 24;
const MANY_PAGES = 200;

/** A day typed wrong or half typed takes nothing out. */
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Saves the whole chat, or some of its days. */
export function SavePanel({ chat: { title, messages, media } }: { chat: Chat }) {
  const [first, last] = [dayValue(messages[0].at), dayValue(messages[messages.length - 1].at)];
  const [from, setFrom] = useState(first);
  const [to, setTo] = useState(last);
  const [withPhotos, setWithPhotos] = useState(true);
  const [job, setJob] = useState<PrintJob | null>(null);
  const [isPreparing, setPreparing] = useState(false);
  /** Each print is a new one, even of the same days. */
  const prints = useRef(0);

  const picked = useMemo(() => messages.filter(({ at }) => (!isDay(from) || dayValue(at) >= from) && (!isDay(to) || dayValue(at) <= to)), [messages, from, to]);
  const photos = useMemo(() => picked.filter(({ file }) => file && media.has(file) && mediaKind(file) === "image").length, [picked, media]);
  const pages = Math.ceil(picked.length / MESSAGES_ON_A_PAGE);
  const name = `WhatsApp chat, ${title}`;

  function print() {
    prints.current++;
    setPreparing(true);
    setJob({ title: name, messages: picked, media, withPhotos });
  }

  function openPrintWindow() {
    setPreparing(false);
    // The browser offers the title of the page as the name of the PDF.
    const title = document.title;
    document.title = name;
    window.addEventListener("afterprint", () => {
      document.title = title;
      // While it is here, it is all this page prints.
      setJob(null);
    }, { once: true });
    window.print();
  }

  function saveCsv() {
    const rows = picked.map(({ at, from: person, text, file }) => [dayValue(at), clock(at), asText(person ?? ""), asText(text), asText(file ?? "")]);
    // Excel takes the file for old Western text unless this mark comes first, and breaks every accent.
    saveFile(new File(["\ufeff", toCsv([["date", "time", "from", "message", "file"], ...rows])], `${name}.csv`, { type: "text/csv;charset=utf-8" }));
  }

  const dateField = (label: string, value: string, onValue: (value: string) => void) => (
    <label>{label}<input type="date" value={value} min={first} max={last} onChange={(event) => onValue(event.target.value)} /></label>
  );

  return (
    <div className="chat-save">
      <h3>Keep a copy</h3>
      <div className="chat-days">
        {dateField("From", from, setFrom)}
        {dateField("To", to, setTo)}
        {photos > 0 && <label className="chat-check"><input type="checkbox" checked={withPhotos} onChange={(event) => setWithPhotos(event.target.checked)} />With {photos === 1 ? "the photo" : `the ${photos.toLocaleString("en-US")} photos`}</label>}
      </div>
      <p role="status">
        {picked.length === 0
          ? "No message in these days."
          : `${picked.length.toLocaleString("en-US")} ${picked.length === 1 ? "message" : "messages"}, about ${pages.toLocaleString("en-US")} ${pages === 1 ? "page" : "pages"} without photos.${pages > MANY_PAGES ? " A PDF this long can take minutes. Try fewer days first." : ""}`}
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" disabled={picked.length === 0 || isPreparing} onClick={print}><Printer size={19} aria-hidden="true" />{isPreparing ? "Getting the pages ready" : "Print or save as PDF"}</button>
        <button type="button" className="btn btn-quiet" disabled={picked.length === 0} onClick={saveCsv}><FileSpreadsheet size={19} aria-hidden="true" />Spreadsheet (CSV)</button>
      </div>
      <p>For a PDF, pick Save as PDF where the print window asks for a printer.</p>
      {job && <PrintedChat key={prints.current} job={job} onReady={openPrintWindow} />}
    </div>
  );
}
