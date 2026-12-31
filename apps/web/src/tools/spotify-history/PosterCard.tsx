/** The picture, with the ways to take it away. */
import { useMemo, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { canShare, posterFile, sharePoster } from "@/lib/poster/save-poster";
import { saveFile } from "@/lib/save-file";
import { PosterArt } from "./PosterArt";
import type { History } from "./history";
import { useStillHere } from "./use-still-here";
import { posterData } from "./poster-data";
import { yearsOf, type Scope } from "./scope";

const sharesImages = () => canShare(new File([], "poster.png", { type: "image/png" }));

/** "2024", or "2019 to 2026" for all of it. */
function titleOf(history: History, year: number | null): string {
  if (year !== null) return String(year);
  const years = yearsOf(history);
  return years.length > 1 ? `${years[0]} to ${years[years.length - 1]}` : String(years[0]);
}

export function PosterCard({ history, scope, isExample }: { history: History; scope: Scope; isExample: boolean }) {
  const data = useMemo(() => posterData(history, scope, titleOf(history, scope.year)), [history, scope]);
  const fileName = `listening-${scope.year ?? "all-years"}`;
  const box = useRef<HTMLDivElement>(null);
  const here = useStillHere();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  async function deliver(hand: (image: File) => void | Promise<void>) {
    const poster = box.current?.querySelector<SVGSVGElement>(".sh-sheet");
    if (!poster || state === "busy") return;
    setState("busy");
    const image = await posterFile(poster, fileName);
    if (!here.current) return;
    setState(image ? "idle" : "failed");
    if (image) await hand(image);
  }

  if (!data) return null;
  return (
    <section className="sh-card sh-poster" data-result aria-labelledby="sh-poster">
      <div ref={box}><PosterArt data={data} isExample={isExample} /></div>
      <div>
        <h3 id="sh-poster">A picture to keep</h3>
        <p>It follows the year picked above and is made here, at 1080 by 1350.</p>
        <p className="sh-actions">
          <button type="button" className="btn" disabled={state === "busy"} onClick={() => void deliver(saveFile)}><Download size={19} aria-hidden="true" />{state === "busy" ? "Making it…" : "Save image"}</button>
          {sharesImages() && <button type="button" className="btn btn-quiet" disabled={state === "busy"} onClick={() => void deliver(sharePoster)}><Share2 size={19} aria-hidden="true" />Share</button>}
        </p>
        {state === "failed" && <p role="alert">This browser could not make the image. A screenshot works too.</p>}
      </div>
    </section>
  );
}
