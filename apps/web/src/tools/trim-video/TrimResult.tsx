import { useEffect, useRef } from "react";
import { Download } from "lucide-react";
import { formatTime } from "@/components/tools/piece/time";
import { readableSize } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import type { CutResult } from "./cut-video";
import { leftOutNote } from "./words";

export function TrimResult({ result: { file, seconds, leftOut, url } }: { result: CutResult & { url: string } }) {
  const panel = useRef<HTMLElement>(null);
  // It shows below the button that made it, which on a phone is off the screen.
  useEffect(() => {
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    // In braces: Chrome hands back a promise here, and React would take it for a cleanup.
    panel.current?.scrollIntoView({ block: "nearest", behavior });
  }, [url]);

  return (
    <section ref={panel} className="trim-result">
      <video src={url} controls playsInline preload="metadata" aria-label="The piece you cut" />
      <div>
        <h2 role="status">{file.name}</h2>
        <p>{formatTime(seconds)} long, {readableSize(file.size)}</p>
        {leftOut.length > 0 && <p>{leftOutNote(leftOut)}</p>}
        <button type="button" className="btn" onClick={() => saveFile(file)}><Download size={19} aria-hidden="true" />Download</button>
      </div>
    </section>
  );
}
