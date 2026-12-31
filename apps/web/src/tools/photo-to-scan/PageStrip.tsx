/** Every page in order, small: pick one, move it or take it out. */
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import type { Look } from "./clean";
import { FlatView } from "./FlatView";
import type { Page } from "./pages";

type Props = { pages: Page[]; selected: number; look: Look; isBusy: boolean; onSelect: (id: number) => void; onMove: (id: number, by: -1 | 1) => void; onDelete: (id: number) => void };

const THUMB_LONG = 260;

export function PageStrip({ pages, selected, look, isBusy, onSelect, onMove, onDelete }: Props) {
  return (
    <ol className="ps-strip">
      {pages.map((page, i) => (
        <li key={page.id} data-selected={page.id === selected || undefined}>
          <button type="button" className="ps-thumb" aria-pressed={page.id === selected} onClick={() => onSelect(page.id)}>
            <FlatView page={page} look={look} limit={THUMB_LONG} label={`Page ${i + 1}`} />
          </button>
          <p>Page {i + 1}{!page.isSure && <span>check the corners</span>}</p>
          <div>
            <button type="button" aria-label={`Move page ${i + 1} earlier`} disabled={i === 0 || isBusy} onClick={() => onMove(page.id, -1)}><ArrowLeft size={18} aria-hidden="true" /></button>
            <button type="button" aria-label={`Move page ${i + 1} later`} disabled={i === pages.length - 1 || isBusy} onClick={() => onMove(page.id, 1)}><ArrowRight size={18} aria-hidden="true" /></button>
            <button type="button" aria-label={`Delete page ${i + 1}`} disabled={isBusy} onClick={() => onDelete(page.id)}><Trash2 size={18} aria-hidden="true" /></button>
          </div>
        </li>
      ))}
    </ol>
  );
}
