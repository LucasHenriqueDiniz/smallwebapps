import { useRef } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { PasswordForm } from "@/components/tools/pdf/PasswordForm";
import { useLanding } from "@/components/tools/trip/land";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { Grid } from "./Grid";
import type { Sheet } from "./pages";
import { Toolbar } from "./Toolbar";
import { useArrangement } from "./use-arrangement";
import { useFiles, type Source } from "./use-files";
import { useSaving } from "./use-saving";
import "./arrange.css";

export default function ArrangePdfApp() {
  const names = useRef<ReadonlyMap<number, string>>(new Map());
  const sheetId = useRef(0);
  const labelOf = ({ source, page }: Sheet) => (names.current.size > 1 ? `${names.current.get(source)} page ${page}` : `Page ${page}`);
  const arrangement = useArrangement(labelOf);
  const { sources, locked, errors, problem, isTrying, trip, add, tryPassword, skip } = useFiles(addPages);
  const saving = useSaving();
  names.current = new Map([...sources].map(([id, { name }]) => [id, name]));

  function addPages(added: Source[]) {
    arrangement.add(added.flatMap(({ id, pdf }) => Array.from({ length: pdf.numPages }, (_, i) => ({ id: ++sheetId.current, source: id, page: i + 1, turn: 0 }))));
  }

  const hasFiles = sources.size > 0 || locked.length > 0;
  const isShown = hasFiles && trip.phase === "rest";
  useLanding(isShown);
  useHandedFile((file) => void add([file]));
  const all = [...sources.values()];
  const title = all.length === 1 ? all[0].name : `${all.length} PDFs`;

  return (
    <>
      <DropZone
        kind="pages"
        title="Drop the PDFs to arrange or join"
        hint="One or many. You see every page, and put them in the order you want."
        accept={acceptOf("arrange-pdf-pages")}
        multiple
        onFile={(_, files) => void add(files)}
        trip={trip}
        file={isShown ? (all.length > 0 ? title : locked[0].name) : null}
      />

      {errors.map((error) => <ToolError key={error}>{error}</ToolError>)}

      {locked.length > 0 && (
        <section data-result className="grid gap-3 rounded-2xl bg-white p-6">
          <PasswordForm key={`${locked[0].name}-${locked.length}`} title={`${locked[0].name} has a password`} problem={problem} action="Open it" isBusy={isTrying} onPassword={(password) => void tryPassword(password)} />
          <button type="button" className="btn btn-quiet justify-self-start" onClick={skip}>Leave this file out</button>
        </section>
      )}

      {sources.size > 0 && (
        <section data-result className="arrange">
          <Toolbar arrangement={arrangement} files={sources.size} isWriting={saving.isWriting} isOpening={trip.phase !== "rest"} onAdd={(files) => void add(files)} onSave={() => void saving.save(arrangement.list, sources)} />
          <p id="arrange-help" className="arrange-help">
            <span className="arrange-mouse">Drag pages into place. Click to select, Shift and click for a range. On a keyboard: Space picks a page up and puts it down, arrows carry it, Delete removes it, R turns it.</span>
            <span className="arrange-finger">Drag a page by its grip. Tap pages to select several.</span>
          </p>
          <p className="sr-only" role="status">{arrangement.said}</p>
          {saving.saved?.list === arrangement.list && (
            <p className="arrange-saved" role="status">
              {saving.saved.said}
              {all.some(({ wasLocked }) => wasLocked) && " It opens without a password."}
              {all.some(({ hasCertificate }) => hasCertificate) && " The certificate signature of the original no longer counts."}
            </p>
          )}
          {saving.problem && <ToolError>{saving.problem}</ToolError>}
          {arrangement.list.length === 0
            ? <p className="arrange-none">No pages left. Press Undo, or add a PDF.</p>
            : <Grid arrangement={arrangement} sources={sources} labelOf={labelOf} />}
        </section>
      )}
    </>
  );
}
