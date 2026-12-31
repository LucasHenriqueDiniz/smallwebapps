/** The pages in hand: opening photos, putting them in order and letting them go. */
import { useEffect, useRef, useState } from "react";
import type { Trip } from "@/components/tools/trip/use-trip";
import { isLoadFailure, LOAD_FAILED } from "@/lib/load-failed";
import { NOT_A_PICTURE } from "@/lib/picture";
import { openPage, type Page } from "./pages";
import { stopScanner } from "./scanner";
import { inTurn } from "./turns";

export function usePages(trip: Trip) {
  const [pages, setPages] = useState<Page[]>([]);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState("");
  const lastId = useRef(0);
  const held = useRef<Page[]>([]);
  held.current = pages;
  /** A second drop waits for the first, so that no page is lost and the order stays. */
  const queue = useRef(inTurn());
  const isGone = useRef(false);

  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
      held.current.forEach((page) => page.view.close());
      stopScanner();
    };
  }, []);

  function open(files: File[]) {
    setError("");
    return queue.current(() => add(files));
  }

  async function add(files: File[]) {
    if (isGone.current) return;
    await trip.start(files[0].name, files.length > 1 ? `Finding ${files.length} sheets` : "Finding the sheet");
    const added: Page[] = [];
    const unread: string[] = [];
    try {
      for (const [i, file] of files.entries()) {
        const page = await openPage(file, ++lastId.current);
        if (page) added.push(page);
        else unread.push(file.name);
        trip.goTo((i + 1) / files.length);
      }
    } catch (reason) {
      added.forEach((page) => page.view.close());
      setError(isLoadFailure(reason) ? LOAD_FAILED : "These photos could not be read. Try again, or add fewer at a time.");
      return trip.giveBack();
    }
    if (unread.length > 0) setError(added.length === 0 ? NOT_A_PICTURE : `Left out, because this browser cannot open them: ${unread.join(", ")}.`);
    if (added.length === 0) return trip.giveBack();
    await trip.arrive();
    // Somebody who left the page meanwhile has nothing to show them on.
    if (isGone.current) return added.forEach((page) => page.view.close());
    setPages((old) => [...old, ...added]);
    setSelected(added[0].id);
    trip.rest();
  }

  const change = (id: number, patch: Partial<Page>) => setPages((old) => old.map((page) => (page.id === id ? { ...page, ...patch } : page)));

  function move(id: number, by: -1 | 1) {
    setPages((old) => {
      const from = old.findIndex((page) => page.id === id);
      const next = [...old];
      [next[from], next[from + by]] = [next[from + by], next[from]];
      return next;
    });
  }

  function remove(id: number) {
    const at = pages.findIndex((page) => page.id === id);
    pages[at].view.close();
    const left = pages.filter((page) => page.id !== id);
    setPages(left);
    if (id === selected) setSelected(left[Math.min(at, left.length - 1)]?.id ?? 0);
  }

  return { pages, selected, error, open, change, move, remove, select: setSelected };
}
