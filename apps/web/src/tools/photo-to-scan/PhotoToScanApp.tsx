import { useState } from "react";
import { RotateCw } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import type { Look } from "./clean";
import { CornerEditor } from "./CornerEditor";
import { FlatView } from "./FlatView";
import type { PaperChoice } from "./page-size";
import { PageStrip } from "./PageStrip";
import { insetQuad } from "./quad";
import { SaveBar } from "./SaveBar";
import { usePages } from "./use-pages";
import "./photo-to-scan.css";

const PREVIEW_LONG = 1100;

export default function PhotoToScanApp() {
  const trip = useTrip();
  const { pages, selected, error, open, change, move, remove, select } = usePages(trip);
  const [look, setLook] = useState<Look>("colour");
  const [choice, setChoice] = useState<PaperChoice>("sheet");
  const [isBusy, setBusy] = useState(false);
  const isShown = pages.length > 0 && trip.phase === "rest";
  useLanding(isShown);
  useHandedFile((file) => void open([file]));

  const page = pages.find((one) => one.id === selected);
  const number = page ? pages.indexOf(page) + 1 : 0;

  return (
    <>
      <DropZone
        kind="scan"
        title="Drop photos of your sheets"
        hint="One photo a page, taken as they lie on a table. They do not have to be straight."
        accept={acceptOf("photo-to-scan")}
        multiple
        onFile={(_, all) => { if (!isBusy) void open(all); }}
        trip={trip}
        file={isShown ? `${pages.length} ${pages.length === 1 ? "page" : "pages"}` : null}
      />

      {error && <ToolError>{error}</ToolError>}

      {isShown && page && (
        <section data-result className="ps-work rounded-2xl bg-white p-4 sm:p-6">
          <div className="ps-columns">
            <div className="grid content-start gap-3">
              <h3>Page {number}: the corners</h3>
              <p className={page.isSure ? "m-0 text-slate-600" : "ps-ask"} role="status">
                {page.isSure ? "Drag a corner if it is not on the sheet." : "Put the four corners on the sheet."}
              </p>
              <CornerEditor key={page.id} view={page.view} quad={page.quad} onQuad={(quad) => change(page.id, { quad, isSure: true })} />
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn btn-quiet" onClick={() => change(page.id, { turn: (page.turn + 1) % 4 })}><RotateCw size={19} aria-hidden="true" />Turn the page</button>
                <button type="button" className="btn btn-quiet" onClick={() => change(page.id, { quad: insetQuad(0), isSure: true })}>Use the whole photo</button>
              </div>
            </div>
            <div className="grid content-start gap-3">
              <h3>The page you get</h3>
              <div className="ps-result">
                <FlatView key={page.id} page={page} look={look} choice={choice} limit={PREVIEW_LONG} label={`Page ${number}, straightened`} />
              </div>
            </div>
          </div>
          <PageStrip pages={pages} selected={page.id} look={look} isBusy={isBusy} onSelect={select} onMove={move} onDelete={remove} />
          <SaveBar pages={pages} look={look} choice={choice} isBusy={isBusy} onLook={setLook} onChoice={setChoice} onBusy={setBusy} />
        </section>
      )}
    </>
  );
}
