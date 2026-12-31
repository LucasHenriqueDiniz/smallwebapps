/** The order of the pages, what is selected, what is being carried and what was said about it. */
import { useRef, useState } from "react";
import { between, change, counted, EMPTY, moved, only, ordinal, stepped, turned, undo, without, type Sheet } from "./pages";

export function useArrangement(labelOf: (sheet: Sheet) => string) {
  const [history, setHistory] = useState(EMPTY);
  /** The order while something is being carried, before it is put down. */
  const [draft, setDraft] = useState<Sheet[] | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [active, setActive] = useState<number | null>(null);
  const [carried, setCarried] = useState<ReadonlySet<number>>(new Set());
  const [said, setSaid] = useState("");
  const anchor = useRef<number | null>(null);
  const list = draft ?? history.now;

  const place = (next: readonly Sheet[], id: number) => `${ordinal(next.findIndex((sheet) => sheet.id === id) + 1)} of ${next.length}`;
  const sheetOf = (id: number) => list.find((sheet) => sheet.id === id)!;
  /** The focused page, or the whole selection when it is part of it. */
  const group = (id: number): ReadonlySet<number> => (selected.has(id) ? selected : new Set([id]));

  function apply(next: Sheet[], message: string) {
    setHistory((old) => change(old, next));
    setSaid(message);
  }

  function relocated(next: Sheet[], id: number) {
    const size = group(id).size;
    return size > 1 ? `${counted(size)} now start ${place(next, id)}` : `${labelOf(sheetOf(id))} is now ${place(next, id)}`;
  }

  function select(id: number, isRange: boolean) {
    // Read now: the update below runs later, when the anchor is already this page.
    const from = anchor.current;
    setSelected((old) => {
      if (isRange && from !== null) return new Set([...old, ...between(list, from, id)]);
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });
    anchor.current = id;
  }

  function remove(ids: ReadonlySet<number>) {
    const at = list.findIndex(({ id }) => ids.has(id));
    const next = without(list, ids);
    apply(next, `${counted(ids.size)} removed. Undo brings ${ids.size === 1 ? "it" : "them"} back.`);
    setSelected(new Set());
    setActive(next[Math.min(at, next.length - 1)]?.id ?? null);
  }

  return {
    list, selected, active, carried, said, canUndo: history.past.length > 0,
    setActive, select, remove, group,
    add(sheets: Sheet[]) {
      setHistory((old) => change(old, [...old.now, ...sheets]));
      setActive((old) => old ?? sheets[0]?.id ?? null);
    },
    selectAll: () => setSelected(new Set(list.map(({ id }) => id))),
    clear: () => setSelected(new Set()),
    turn: (ids: ReadonlySet<number>) => apply(turned(list, ids), `${counted(ids.size)} turned.`),
    keepOnly() {
      const next = only(list, selected);
      apply(next, `Kept ${counted(next.length)}.`);
      setSelected(new Set());
    },
    moveTo(number: number) {
      const next = moved(list, selected, number - 1);
      const first = next.find(({ id }) => selected.has(id));
      if (first) apply(next, `${counted(selected.size)} moved. ${selected.size > 1 ? "They start" : "It is"} ${place(next, first.id)}.`);
    },
    shift(id: number, by: number) {
      const next = stepped(list, group(id), by);
      apply(next, relocated(next, id));
    },
    undo() {
      setHistory(undo);
      setSelected(new Set());
      setSaid("Undone.");
    },

    /** Carrying: shown where it would land, and one step of the history once put down. */
    pick(id: number) {
      setCarried(group(id));
      setDraft([...list]);
      setSaid(`Picked up ${labelOf(sheetOf(id))}, ${place(list, id)}. Arrows carry it, Space puts it down, Escape gives up.`);
    },
    preview(next: Sheet[], id: number) {
      setDraft(next);
      setSaid(relocated(next, id));
    },
    carry: (id: number, by: number) => {
      const next = stepped(list, carried, by);
      setDraft(next);
      setSaid(relocated(next, id));
    },
    drop(id: number) {
      apply(list, `${labelOf(sheetOf(id))} put down, ${place(list, id)}.`);
      setDraft(null);
      setCarried(new Set());
    },
    cancel() {
      setDraft(null);
      setCarried(new Set());
      setSaid("Put back where it was.");
    },
  };
}

export type Arrangement = ReturnType<typeof useArrangement>;
