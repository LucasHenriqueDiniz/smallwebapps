import { memo } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Check, GripVertical, RotateCw, Trash2 } from "lucide-react";
import type { Sheet } from "./pages";
import { Thumb } from "./Thumb";

export type Handlers = {
  onPress: (id: number, isRange: boolean) => void;
  onKey: (id: number, event: React.KeyboardEvent) => void;
  onDrag: (event: React.PointerEvent<HTMLElement>, id: number) => void;
  onFocus: (id: number) => void;
  onTurn: (id: number) => void;
  onRemove: (id: number) => void;
};

type Props = {
  sheet: Sheet;
  pdf: PDFDocumentProxy;
  /** Its place in the new order. */
  place: number;
  label: string;
  /** Which of the files, when there are several. */
  file: { name: string; color: number } | null;
  isSelected: boolean;
  isCarried: boolean;
  isActive: boolean;
  handlers: Handlers;
};

function Card({ sheet, pdf, place, label, file, isSelected, isCarried, isActive, handlers }: Props) {
  const { id } = sheet;
  const tabIndex = isActive ? 0 : -1;
  return (
    <li data-id={id} data-selected={isSelected || undefined} data-carried={isCarried || undefined} data-color={file?.color} onPointerDown={(event) => handlers.onDrag(event, id)}>
      <button
        type="button"
        className="arrange-page"
        tabIndex={tabIndex}
        aria-pressed={isSelected}
        aria-label={`${label}, now number ${place}`}
        aria-describedby="arrange-help"
        onClick={(event) => handlers.onPress(id, event.shiftKey)}
        onKeyDown={(event) => handlers.onKey(id, event)}
        // The browser would press the button when Space comes up, after it has picked the page up.
        onKeyUp={(event) => { if (event.key === " ") event.preventDefault(); }}
        onFocus={() => handlers.onFocus(id)}
      >
        <Thumb pdf={pdf} page={sheet.page} turn={sheet.turn} />
        <span className="arrange-number">{place}</span>
        {isSelected && <span className="arrange-tick"><Check size={18} aria-hidden="true" /></span>}
      </button>
      <p title={file?.name}>{file ? `${file.name}, page ${sheet.page}` : `Page ${sheet.page}`}</p>
      <div className="arrange-actions">
        <span className="arrange-grip" data-handle aria-hidden="true"><GripVertical size={20} /></span>
        <button type="button" data-action tabIndex={tabIndex} aria-label={`Turn ${label}`} onClick={() => handlers.onTurn(id)}><RotateCw size={18} aria-hidden="true" /></button>
        <button type="button" data-action tabIndex={tabIndex} aria-label={`Delete ${label}`} onClick={() => handlers.onRemove(id)}><Trash2 size={18} aria-hidden="true" /></button>
      </div>
    </li>
  );
}

/** Three hundred of them must not all draw again when one moves. */
export const PageCard = memo(Card, (before, after) =>
  before.sheet === after.sheet && before.place === after.place && before.label === after.label && before.isSelected === after.isSelected &&
  before.isCarried === after.isCarried && before.isActive === after.isActive && before.file?.name === after.file?.name && before.pdf === after.pdf);
