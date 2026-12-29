import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { mediaKind, type Media } from "./open-chat";
import type { Message } from "./parse";
import { clock, dayName, isSameDay, shortDay } from "./when";

export type PrintJob = { title: string; messages: Message[]; media: Map<string, Media>; withPhotos: boolean };

type Props = { job: PrintJob; onReady: () => void };

/**
 * The chat as it goes on paper. It is out of sight on the screen, and while it is
 * here it is the only thing the page prints. It says once that its photos are in.
 */
export function PrintedChat({ job: { title, messages, media, withPhotos }, onReady }: Props) {
  const paper = useRef<HTMLElement>(null);
  const [photos, setPhotos] = useState<Map<string, string> | null>(null);
  const tellReady = useRef(onReady);
  tellReady.current = onReady;

  useEffect(() => {
    let isGone = false;
    const urls = new Map<string, string>();
    async function load() {
      const wanted = withPhotos ? messages.flatMap(({ file }) => (file && mediaKind(file) === "image" ? file : [])) : [];
      for (const name of new Set(wanted)) {
        const blob = await media.get(name)?.read().catch(() => null);
        if (isGone) return;
        if (blob) urls.set(name, URL.createObjectURL(blob));
      }
      setPhotos(urls);
    }
    void load();
    return () => {
      isGone = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [messages, media, withPhotos]);

  useEffect(() => {
    if (!photos) return;
    let isGone = false;
    const images = [...paper.current!.querySelectorAll("img")];
    void Promise.all(images.map((image) => image.decode().catch(() => undefined))).then(() => { if (!isGone) tellReady.current(); });
    return () => { isGone = true; };
  }, [photos]);

  return createPortal(
    <article ref={paper} className="chat-paper" aria-hidden="true">
      <h1>{title}</h1>
      <p>{messages.length.toLocaleString("en-US")} messages, {shortDay(messages[0].at)} to {shortDay(messages[messages.length - 1].at)}</p>
      {photos && messages.map(({ at, from, text, file }, i) => (
        <div key={i}>
          {(i === 0 || !isSameDay(at, messages[i - 1].at)) && <h2>{dayName(at)}</h2>}
          <div className={from ? "chat-paper-line" : "chat-paper-line is-note"}>
            <time>{clock(at)}</time>
            <div>
              {from && <strong>{from}</strong>}
              {file && (photos.has(file) ? <img src={photos.get(file)} alt="" /> : <em>{file}</em>)}
              {text && <span dir="auto">{text}</span>}
            </div>
          </div>
        </div>
      ))}
    </article>,
    document.body,
  );
}
