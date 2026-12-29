import { useEffect, useRef, useState } from "react";
import { FileDown, FileX2 } from "lucide-react";
import { readableSize } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import { asPicture, mediaKind, type Media } from "./open-chat";

type Props = { name: string; media: Media | undefined };

/** A photo is taken out of the zip when it comes on the screen, and let go when its page of messages does. */
export function Attachment({ name, media }: Props) {
  const place = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState("");
  const [hasFailed, setFailed] = useState(false);
  const kind = mediaKind(name);

  useEffect(() => {
    if (!media || kind === "document") return;
    let made = "";
    let isGone = false;
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      media.read().then((blob) => {
        if (!isGone) setUrl((made = URL.createObjectURL(kind === "image" ? asPicture(blob, name) : blob)));
      }, () => setFailed(true));
    });
    watcher.observe(place.current!);
    return () => {
      isGone = true;
      watcher.disconnect();
      if (made) URL.revokeObjectURL(made);
    };
  }, [media, kind, name]);

  if (!media) return <p className="chat-file"><FileX2 size={20} aria-hidden="true" />{name}<small>Not in this export</small></p>;

  if (kind === "document" || hasFailed) {
    return (
      <button type="button" className="chat-file" onClick={() => void media.read().then((blob) => saveFile(new File([blob], name)), () => setFailed(true))}>
        <FileDown size={20} aria-hidden="true" />{name}<small>{hasFailed ? "This one cannot be opened" : readableSize(media.size)}</small>
      </button>
    );
  }

  return (
    <div ref={place} className={`chat-media is-${kind}`}>
      {url && kind === "image" && <a href={url} target="_blank" rel="noopener"><img src={url} alt={name} onError={() => setFailed(true)} /></a>}
      {url && kind === "video" && <video src={url} controls preload="metadata" onError={() => setFailed(true)} />}
      {url && kind === "audio" && <audio src={url} controls preload="metadata" onError={() => setFailed(true)} />}
    </div>
  );
}
