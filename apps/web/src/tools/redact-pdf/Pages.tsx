import { useRef } from "react";
import { SquarePlus } from "lucide-react";
import { BoxLayer } from "@/components/tools/boxes/BoxLayer";
import { around } from "@/components/tools/boxes/box";
import { PdfPage } from "@/components/tools/pdf/PdfPage";
import type { OpenDocument } from "../sign-pdf/open-document";
import type { Redaction } from "./use-redaction";

/** A box dropped with a tap: about a line of text. */
const TAP = { w: 0.26, h: 0.03 };

export const pageId = (number: number) => `redact-page-${number}`;

export function Pages({ opened, redaction }: { opened: OpenDocument; redaction: Redaction }) {
  const list = useRef<HTMLOListElement>(null);
  const { marks, selected, setSelected, update, remove, add } = redaction;

  function addInMiddle(page: number) {
    add(page, around({ x: 0.5, y: 0.5 }, TAP.w, TAP.h));
    // The arrows move it from here, without a way back from the top of the page.
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`#${pageId(page)} [data-selected] .box-body`)?.focus({ preventScroll: true }));
  }

  return (
    <ol ref={list} className="redact-pages">
      {Array.from({ length: opened.pdf.numPages }, (_, i) => i + 1).map((page) => (
        <li key={`${opened.name}-${page}`} id={pageId(page)}>
          <PdfPage pdf={opened.pdf} number={page} shape={opened.shape} intent="print">
            {() => (
              <BoxLayer
                boxes={marks.filter((mark) => mark.page === page)}
                selected={selected}
                onSelect={setSelected}
                onChange={update}
                onRemove={remove}
                onAdd={(place) => add(page, place)}
                tapSize={TAP}
                label={(_, i) => `Box ${i + 1} on page ${page}`}
              />
            )}
          </PdfPage>
          <p>
            <span>Page {page} of {opened.pdf.numPages}</span>
            <button type="button" onClick={() => addInMiddle(page)} aria-label={`Add a box on page ${page}`}><SquarePlus size={18} aria-hidden="true" />Add a box</button>
          </p>
        </li>
      ))}
    </ol>
  );
}
