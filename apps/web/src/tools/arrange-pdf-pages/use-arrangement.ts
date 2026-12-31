/** The order of the pages, what is selected, what is being carried and what was said about it. */
import { useRef, useState } from "react";
import { added, cancelled, carried as carriedOn, changed, dropped, EMPTY_BOARD, isCarrying, picked, shown, undone } from "./board";
import { between, counted, moved, only, ordinal, stepped, turned, without, type Sheet } from "./pages";

export function useArrangement(labelOf: (sheet: Sheet) => string) {
  const [board, setBoard] = useState(EMPTY_BOARD);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [active, setActive] = useState<number | null>(null);
  const [said, setSaid] = useState("");
  const anchor = useRef<number | null>(null);
  const list = shown(board);
  const { carried } = board;
  const isBusy = isCarrying(board);

  const place = (next: readonly Sheet[], id: number) => `${ordinal(next.findIndex((sheet) => sheet.id === id) + 1)} of ${next.length}`;
  const sheetOf = (id: number) => list.find((sheet) => sheet.id === id)!;
  /** The focused page, or the whole selection when it is part of it. */
  const group = (id: number): ReadonlySet<number> => (selected.has(id) ? selected : new Set([id]));

  function apply(next: Sheet[], message: string) {
    setBoard((old) => changed(old, next));
    setSaid(message);
  }

  function relocated(next: Sheet[], id: number) {
    const size = group(id).size;
    return size > 1 ? `${counted(size)} now start ${place(next, id)}` : `${labelOf(sheetOf(id))} is now ${place(next, id)}`;
  }

  // While pages are carried, the other actions do nothing and say nothing.
  function select(id: number, isRange: boolean) {
    if (isBusy) return;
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
    if (isBusy) return;
    const at = list.findIndex(({ id }) => ids.has(id));
    const next = without(list, ids);
    apply(next, `${counted(ids.size)} removed. Undo brings ${ids.size === 1 ? "it" : "them"} back.`);
    setSelected(new Set());
    setActive(next[Math.min(at, next.length - 1)]?.id ?? null);
  }

  return {
    list, selected, active, carried, said, isCarrying: isBusy, canUndo: !isBusy && board.history.past.length > 0,
    setActive, select, remove, group,
    add(sheets: Sheet[]) {
      setBoard((old) => added(old, sheets));
      setActive((old) => old ?? sheets[0]?.id ?? null);
    },
    selectAll: () => setSelected(new Set(list.map(({ id }) => id))),
    clear: () => setSelected(new Set()),
    turn(ids: ReadonlySet<number>) {
      if (!isBusy) apply(turned(list, ids), `${counted(ids.size)} turned.`);
    },
    keepOnly() {
      if (isBusy) return;
      const next = only(list, selected);
      apply(next, `Kept ${counted(next.length)}.`);
      setSelected(new Set());
    },
    moveTo(number: number) {
      if (isBusy) return;
      const next = moved(list, selected, number - 1);
      const first = next.find(({ id }) => selected.has(id));
      if (first) apply(next, `${counted(selected.size)} moved. ${selected.size > 1 ? "They start" : "It is"} ${place(next, first.id)}.`);
    },
    shift(id: number, by: number) {
      const next = stepped(list, group(id), by);
      apply(next, relocated(next, id));
    },
    undo() {
      if (isBusy) return;
      setBoard(undone);
      setSelected(new Set());
      setSaid("Undone.");
    },

    /** Carrying: shown where it would land, and one step of the history once put down. */
    pick(id: number) {
      const ids = group(id);
      setBoard((old) => picked(old, ids));
      setSaid(`Picked up ${labelOf(sheetOf(id))}, ${place(list, id)}. Arrows carry it, Space puts it down, Escape gives up.`);
    },
    preview(slot: number, id: number) {
      setBoard((old) => carriedOn(old, (now) => moved(now, old.carried, slot)));
      setSaid(relocated(moved(list, carried, slot), id));
    },
    carry(id: number, by: number) {
      setBoard((old) => carriedOn(old, (now) => stepped(now, old.carried, by)));
      setSaid(relocated(stepped(list, carried, by), id));
    },
    drop(id: number) {
      setBoard(dropped);
      setSaid(`${labelOf(sheetOf(id))} put down, ${place(list, id)}.`);
    },
    cancel() {
      setBoard(cancelled);
      setSaid("Put back where it was.");
    },
  };
}

export type Arrangement = ReturnType<typeof useArrangement>;
