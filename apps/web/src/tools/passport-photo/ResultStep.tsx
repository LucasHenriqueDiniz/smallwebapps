/** The photo as it will come out, what is wrong with it, and the files. */
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { HEAD_SHARES, type PhotoDocument } from "./documents";
import { leavesPhoto, type Frame, type Point } from "./geometry";
import { outputFor, tooSmall } from "./output";
import { Preview } from "./Preview";
import { savePhoto, saveProblem, saveSheet } from "./save";
import { layoutSheet, type PaperName } from "./sheet";
import { SheetPanel } from "./SheetPanel";

type Props = { picture: ImageBitmap; doc: PhotoDocument; frame: Frame; top: Point; chin: Point; share: number; isMarked: boolean; onShare: (share: number) => void };

const sizesTaken = ([least, most]: [number, number]) => (least ? `from ${least} to ${most} KB` : `up to ${most} KB`);

const OFF_THE_PHOTO = "The frame reaches past the edge of your photo, so that part comes out white. Take the photo again with more room around your head.";

export function ResultStep({ picture, doc, frame, top, chin, share, isMarked, onShare }: Props) {
  const [paper, setPaper] = useState<PaperName>("4x6");
  const { note, isBusy, save } = useSaving(doc);
  const shape = doc.width / doc.height;
  const output = outputFor(doc, frame);
  const sheet = layoutSheet(paper, doc);
  const warnings = isMarked ? [tooSmall(doc, frame, output), leavesPhoto(frame, picture.width, picture.height) ? OFF_THE_PHOTO : null].flatMap((warning) => warning ?? []) : [];

  return (
    <>
      <div className="grid content-start gap-3">
        <h3>2. Check it and download</h3>
        <Preview picture={picture} frame={frame} shape={shape} top={top} chin={chin} measure={doc.head && doc.unit === "mm" ? `Between the lines: ${Math.round(share * doc.height)} mm` : null} />
        {!doc.head && (
          <label className="pp-slider">
            <span>Size of the head</span>
            <input type="range" className="slider" min={HEAD_SHARES.least} max={HEAD_SHARES.most} step="0.01" value={share} onChange={(event) => onShare(Number(event.target.value))} />
          </label>
        )}
        {!isMarked && !doc.refused && <p className="m-0 font-semibold" role="status">Move both lines to get your photo.</p>}
        {warnings.map((warning) => <p key={warning} className="m-0 font-medium text-amber-800" role="status">{warning}</p>)}
        {doc.refused ? (
          <p className="pp-refused">No download for this one, for the reason given above. For anything else in this size, choose Other size.</p>
        ) : (
          <>
            <button type="button" className="btn" disabled={!isMarked || isBusy} onClick={() => void save(() => savePhoto(picture, frame, doc))}>
              <Download size={19} aria-hidden="true" />Download the photo
            </button>
            <p className="m-0 text-slate-600">{output.width} × {output.height} pixels{output.dpi ? `, ${output.dpi} dpi` : ""}{output.kilobytes && `, ${sizesTaken(output.kilobytes)}`}. Your face, the light and the background are left as they are.</p>
          </>
        )}
        {note && <p className="m-0 font-medium" role="status">{note}</p>}
      </div>
      {!doc.refused && doc.unit === "mm" && (
        <SheetPanel {...{ picture, frame, shape, paper, sheet, isBusy, doc }} canSave={isMarked} onPaper={setPaper} onSave={(kind) => void save(() => saveSheet(kind, picture, frame, doc, paper, sheet))} />
      )}
    </>
  );
}

function useSaving(doc: PhotoDocument) {
  const [note, setNote] = useState("");
  const [isBusy, setBusy] = useState(false);
  useEffect(() => setNote(""), [doc]);

  async function save(write: () => Promise<string>) {
    setBusy(true);
    setNote("");
    try {
      setNote(await write());
    } catch (reason) {
      setNote(saveProblem(reason));
    }
    setBusy(false);
  }

  return { note, isBusy, save };
}
