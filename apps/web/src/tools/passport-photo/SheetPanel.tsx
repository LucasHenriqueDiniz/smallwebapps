/** The sheet of copies to print: what it will look like, on which paper, and the two files of it. */
import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import type { PhotoDocument } from "./documents";
import { drawCrop, drawSheet } from "./draw";
import type { Frame } from "./geometry";
import { PRINT_DPI, sheetDpi } from "./output";
import { PAPERS, type PaperName, type Sheet } from "./sheet";

type Props = {
  doc: PhotoDocument;
  picture: ImageBitmap;
  frame: Frame;
  shape: number;
  paper: PaperName;
  sheet: Sheet;
  isBusy: boolean;
  canSave: boolean;
  onPaper: (paper: PaperName) => void;
  onSave: (kind: "pdf" | "jpg") => void;
};

/** Pixels to the millimetre on the screen. */
const SCREEN_DOTS = 4;
const THUMB = 240;

const PAPER_CHOICES = (Object.keys(PAPERS) as PaperName[]).map((value) => ({ value, label: PAPERS[value].label }));

export function SheetPanel({ doc, picture, frame, shape, paper, sheet, isBusy, canSave, onPaper, onSave }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [copy] = useState(() => document.createElement("canvas"));
  const count = sheet.photos.length;
  const wanted = doc.dpi ?? PRINT_DPI;
  const written = sheetDpi(sheet, wanted);

  useEffect(() => {
    const request = requestAnimationFrame(() => {
      Object.assign(copy, { width: THUMB, height: Math.round(THUMB / shape) });
      drawCrop(copy, picture, frame);
      drawSheet(canvas.current!, copy, sheet, SCREEN_DOTS);
    });
    return () => cancelAnimationFrame(request);
  }, [picture, frame, shape, sheet, copy]);

  return (
    <div className="pp-sheet">
      <div className="pp-paper"><canvas ref={canvas} role="img" aria-label={`A sheet of ${PAPERS[paper].label} with ${count} ${count === 1 ? "photo" : "photos"} and marks to cut by`} /></div>
      <div className="grid content-start gap-4">
        <h3>A sheet to print</h3>
        <Choice legend="Paper" value={paper} options={PAPER_CHOICES} onChange={onPaper} />
        <p className="m-0 font-semibold" aria-live="polite">{count === 0 ? "A photo this size does not fit on this paper." : `${count} ${count === 1 ? "copy" : "copies"}. Print at 100% (actual size), not "fit to page".`}</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn" disabled={!canSave || isBusy || count === 0} onClick={() => onSave("pdf")}><Download size={19} aria-hidden="true" />Sheet as PDF</button>
          <button type="button" className="btn btn-quiet" disabled={!canSave || isBusy || count === 0} onClick={() => onSave("jpg")}><Download size={19} aria-hidden="true" />Sheet as JPG</button>
        </div>
        <p className="m-0 text-slate-600">{doc.printNote ?? "The PDF for your own printer. The JPG for a shop or a photo kiosk."}</p>
        {written < wanted && count > 0 && <p className="m-0 font-medium text-amber-800">On this paper the JPG is written at {written} dpi, not {wanted}: it is too large for more. For {wanted}, take the PDF or the 10 × 15 cm JPG.</p>}
      </div>
    </div>
  );
}
