/** Every page in order, small: pick one, move it or take it out. */
import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import type { Look } from "./clean";
import { FlatView } from "./FlatView";
import { focusAfter, type StripButton } from "./focus";
import type { Page } from "./pages";

type Props = { pages: Page[]; selected: number; look: Look; isBusy: boolean; onSelect: (id: number) => void; onMove: (id: number, by: -1 | 1) => void; onDelete: (id: number) => void };

const THUMB_LONG = 260;

export function PageStrip({ pages, selected, look, isBusy, onSelect, onMove, onDelete }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const next = useRef<ReturnType<typeof focusAfter>>(null);
  useEffect(() => {
    if (!next.current) return;
    const { index, button } = next.current;
    next.current = null;
    list.current?.children[index]?.querySelector<HTMLElement>(`[data-does="${button}"]`)?.focus();
  }, [pages]);

  /** The button pressed may be turned off or taken away by what it does, and the keyboard with it. */
  function act(button: StripButton, at: number) {
    next.current = focusAfter(button, at, pages.length);
    if (button !== "delete") return onMove(pages[at].id, button === "earlier" ? -1 : 1);
    onDelete(pages[at].id);
    // With the only page gone there is no strip left: back to where the next one is picked.
    if (!next.current) requestAnimationFrame(() => document.querySelector<HTMLElement>(".drop-zone :is(button, input, [tabindex])")?.focus());
  }

  return (
    <ol className="ps-strip" ref={list}>
      {pages.map((page, i) => (
        <li key={page.id} data-selected={page.id === selected || undefined}>
          <button type="button" className="ps-thumb" aria-pressed={page.id === selected} onClick={() => onSelect(page.id)}>
            <FlatView page={page} look={look} limit={THUMB_LONG} label={`Page ${i + 1}`} />
          </button>
          <p>Page {i + 1}{!page.isSure && <span>check the corners</span>}</p>
          <div>
            <button type="button" aria-label={`Move page ${i + 1} earlier`} disabled={i === 0 || isBusy} data-does="earlier" onClick={() => act("earlier", i)}><ArrowLeft size={18} aria-hidden="true" /></button>
            <button type="button" aria-label={`Move page ${i + 1} later`} disabled={i === pages.length - 1 || isBusy} data-does="later" onClick={() => act("later", i)}><ArrowRight size={18} aria-hidden="true" /></button>
            <button type="button" aria-label={`Delete page ${i + 1}`} disabled={isBusy} data-does="delete" onClick={() => act("delete", i)}><Trash2 size={18} aria-hidden="true" /></button>
          </div>
        </li>
      ))}
    </ol>
  );
}
