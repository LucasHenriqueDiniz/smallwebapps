/** What shows once a photo is open: the two lines on one side, what comes out on the other. */
import { useState } from "react";
import { headShare, type PhotoDocument } from "./documents";
import { frameFor } from "./geometry";
import { MarkPhoto } from "./MarkPhoto";
import { ResultStep } from "./ResultStep";
import { useMarks } from "./use-marks";

const WIDEST_TILT = 15;
const TOP_NAMES = { skull: "Top of head (skin, not hair)", hair: "Top of hair", head: "Top of head" };

export function Workspace({ picture, doc }: { picture: ImageBitmap; doc: PhotoDocument }) {
  const { marks, isSet, isMarked, mark } = useMarks();
  const [tilt, setTilt] = useState(0);
  /** A size of head chosen by hand, and for which document. */
  const [chosen, setChosen] = useState<{ id: string; share: number } | null>(null);

  const share = !doc.head && chosen?.id === doc.id ? chosen.share : headShare(doc);
  const inPixels = ({ x, y }: { x: number; y: number }) => ({ x: x * picture.width, y: y * picture.height });
  const [top, chin] = [inPixels(marks.top), inPixels(marks.chin)];
  const frame = frameFor(top, chin, (tilt * Math.PI) / 180, doc.width / doc.height, share);

  return (
    <section data-result className="pp-work rounded-2xl bg-white p-4 sm:p-6">
      <div className="pp-columns">
        <div className="grid content-start gap-3">
          <h3>1. Put the two lines on your head</h3>
          <p className="m-0 text-slate-600">Drag each by its label. The dot in the middle of each goes on the middle of your face.</p>
          <MarkPhoto picture={picture} marks={marks} isSet={isSet} topName={TOP_NAMES[doc.top ?? "head"]} onMark={mark} />
          <label className="pp-slider">
            <span>Straighten <output>{tilt > 0 ? "+" : ""}{tilt}°</output></span>
            <input type="range" className="slider" min={-WIDEST_TILT} max={WIDEST_TILT} step="0.5" value={tilt} onChange={(event) => setTilt(Number(event.target.value))} />
          </label>
        </div>
        <ResultStep {...{ picture, doc, frame, top, chin, share, isMarked }} onShare={(next) => setChosen({ id: doc.id, share: next })} />
      </div>
    </section>
  );
}
