import { useId, useState, type FormEvent } from "react";
import { Download, FilePlus2, RotateCw, Trash2, Undo2 } from "lucide-react";
import { FilePicker } from "@/components/tools/DropZone";
import { acceptOf } from "@/lib/file-kind";
import { counted } from "./pages";
import type { Arrangement } from "./use-arrangement";

type Props = { arrangement: Arrangement; files: number; isWriting: boolean; isOpening: boolean; onAdd: (files: File[]) => void; onSave: () => void };

/** Stays on the screen while the pages scroll under it. */
export function Toolbar({ arrangement, files, isWriting, isOpening, onAdd, onSave }: Props) {
  const { list, selected, canUndo, undo, selectAll, isCarrying } = arrangement;
  return (
    <div className="arrange-bar">
      <div className="arrange-row">
        <strong>{counted(list.length)}{files > 1 ? ` from ${files} files` : ""}</strong>
        {!isOpening && <FilePicker accept={acceptOf("arrange-pdf-pages")} multiple onFile={(_, all) => onAdd(all)}><FilePlus2 size={19} aria-hidden="true" /><span>Add<span className="arrange-wide"> another</span> PDF</span></FilePicker>}
        <button type="button" disabled={!canUndo} onClick={undo}><Undo2 size={18} aria-hidden="true" />Undo</button>
        {selected.size === 0 && list.length > 1 && <button type="button" className="arrange-aside" disabled={isCarrying} onClick={selectAll}>Select all</button>}
        <button type="button" className="btn arrange-save" disabled={list.length === 0 || isWriting || isCarrying} onClick={onSave}><Download size={19} aria-hidden="true" />{isWriting ? "Writing" : "Save PDF"}</button>
      </div>
      {selected.size > 0 && <Selection arrangement={arrangement} />}
    </div>
  );
}

/** What can be done to all the selected pages at once. */
function Selection({ arrangement: { list, selected, turn, remove, keepOnly, moveTo, clear, isCarrying } }: { arrangement: Arrangement }) {
  const [number, setNumber] = useState("");
  const field = useId();

  function move(event: FormEvent) {
    event.preventDefault();
    if (number === "") return;
    moveTo(Number(number));
    setNumber("");
  }

  return (
    <fieldset className="arrange-row arrange-selection" aria-label="Selected pages" disabled={isCarrying}>
      <strong>{selected.size} selected</strong>
      <button type="button" onClick={() => turn(selected)}><RotateCw size={18} aria-hidden="true" />Turn</button>
      <button type="button" onClick={() => remove(selected)}><Trash2 size={18} aria-hidden="true" />Delete</button>
      {selected.size < list.length && <button type="button" onClick={keepOnly}><span>Keep only<span className="arrange-wide"> the selected pages</span><span className="arrange-narrow"> these</span></span></button>}
      <form onSubmit={move}>
        <label htmlFor={field}>Move to</label>
        <input id={field} type="number" inputMode="numeric" min={1} max={list.length} value={number} onChange={(event) => setNumber(event.target.value)} />
        <button type="submit" disabled={number === ""}>Move</button>
      </form>
      <button type="button" className="arrange-aside" onClick={clear}>Clear selection</button>
    </fieldset>
  );
}
