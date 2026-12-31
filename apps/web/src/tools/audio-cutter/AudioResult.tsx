import { useEffect, useRef } from "react";
import { Download } from "lucide-react";
import { formatTime } from "@/components/tools/piece/time";
import { readableSize } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import type { Cut } from "./cut-audio";

/** Firefox writes the ending it knows for a type over ours, and for Opus that is .ogx. It leaves an unknown type alone. */
const asDownload = (file: File) => (file.name.endsWith(".opus") ? new File([file], file.name, { type: "application/octet-stream" }) : file);

export function AudioResult({ result: { file, seconds, url } }: { result: Cut & { url: string } }) {
  const panel = useRef<HTMLElement>(null);
  // It shows below the button that made it, which on a phone is off the screen.
  useEffect(() => {
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    // In braces: Chrome hands back a promise here, and React would take it for a cleanup.
    panel.current?.scrollIntoView({ block: "nearest", behavior });
  }, [url]);

  return (
    <section ref={panel} className="tune-result">
      <div>
        <h2 role="status">{file.name}</h2>
        <p>{formatTime(seconds, 2)} long, {readableSize(file.size)}</p>
      </div>
      <audio controls src={url} preload="metadata" aria-label="The piece you cut" />
      <button type="button" className="btn" onClick={() => saveFile(asDownload(file))}><Download size={19} aria-hidden="true" />Download</button>
    </section>
  );
}
