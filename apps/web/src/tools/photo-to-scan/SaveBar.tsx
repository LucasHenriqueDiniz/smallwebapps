/** The look, the paper and the files. */
import { useState } from "react";
import { Download, Images } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import { LOAD_FAILED } from "@/lib/load-failed";
import type { Look } from "./clean";
import type { PaperChoice } from "./page-size";
import type { Page } from "./pages";
import { savePdf, savePictures } from "./save";

type Props = { pages: Page[]; look: Look; choice: PaperChoice; isBusy: boolean; onLook: (look: Look) => void; onChoice: (choice: PaperChoice) => void; onBusy: (isBusy: boolean) => void };

const LOOKS = [{ value: "colour", label: "Colour" }, { value: "grey", label: "Grey" }, { value: "bw", label: "Black and white" }] as const;
const PAPERS = [{ value: "sheet", label: "Like the sheet" }, { value: "a4", label: "A4" }, { value: "letter", label: "Letter" }] as const;

export function SaveBar({ pages, look, choice, isBusy, onLook, onChoice, onBusy }: Props) {
  const [status, setStatus] = useState("");

  async function save(write: typeof savePdf) {
    onBusy(true);
    try {
      const name = await write({ pages, look, choice, onPage: (number) => setStatus(`Writing page ${number} of ${pages.length}`) });
      setStatus(`Saved as ${name}.`);
    } catch (reason) {
      // A library that never arrived is not the fault of the photos.
      const isLoad = reason instanceof TypeError && /import|fetch/i.test(reason.message);
      setStatus(isLoad ? LOAD_FAILED : "The file could not be written. Try again. If it fails again, delete some pages and do them in two files.");
    }
    onBusy(false);
  }

  return (
    <div className="ps-save">
      <Choice legend="Look" value={look} options={LOOKS} onChange={onLook} />
      <Choice legend="Paper" value={choice} options={PAPERS} onChange={onChoice} />
      <div className="ps-buttons">
        <button type="button" className="btn" disabled={isBusy} onClick={() => void save(savePdf)}><Download size={19} aria-hidden="true" />Download PDF</button>
        <button type="button" className="btn btn-quiet" disabled={isBusy} onClick={() => void save(savePictures)}><Images size={19} aria-hidden="true" />Save as pictures</button>
      </div>
      <p className="m-0 font-medium" role="status">{status}</p>
      <p className="m-0 text-slate-600">The words in this PDF cannot be searched or copied. <a href="/apps/searchable-pdf/">Searchable PDF</a> adds that to it.</p>
    </div>
  );
}
