import { useEffect, useRef, type KeyboardEvent } from "react";
import { actionOf } from "./keys";
import { PageCard, type Handlers } from "./PageCard";
import type { Sheet } from "./pages";
import type { Arrangement } from "./use-arrangement";
import { useDrag } from "./use-drag";
import type { Source } from "./use-files";
import { useFlip } from "./use-flip";

const COLORS = 5;

type Props = { arrangement: Arrangement; sources: ReadonlyMap<number, Source>; labelOf: (sheet: Sheet) => string };

/** How many pages make a row on this screen. */
function columnsOf(grid: HTMLElement): number {
  const cards = [...grid.querySelectorAll<HTMLElement>("li[data-id]")];
  return cards.filter((card) => card.offsetTop === cards[0].offsetTop).length || 1;
}

export function Grid({ arrangement, sources, labelOf }: Props) {
  const grid = useRef<HTMLOListElement>(null);
  const drag = useDrag(grid, arrangement);
  const { list, selected, carried, active } = arrangement;
  /** The page that keeps the focus through a change: moving its card in the list would lose it. */
  const wanted = useRef(false);
  const latest = useRef(arrangement);
  latest.current = arrangement;
  useFlip(grid, list.map(({ id }) => id).join());

  const buttonOf = (id: number) => grid.current?.querySelector<HTMLElement>(`li[data-id="${id}"] .arrange-page`);
  useEffect(() => {
    if (!wanted.current || active === null) return;
    wanted.current = false;
    buttonOf(active)?.focus();
    buttonOf(active)?.scrollIntoView({ block: "nearest" });
  });

  function onKey(id: number, event: KeyboardEvent) {
    const now = latest.current;
    const action = actionOf(event, now.carried.size > 0, columnsOf(grid.current!));
    if (!action) return;
    event.preventDefault();
    wanted.current = true;
    if (action.do === "focus") {
      const at = now.list.findIndex((sheet) => sheet.id === id) + action.by;
      const next = now.list[Math.min(now.list.length - 1, Math.max(0, at))];
      now.setActive(next.id);
    } else if (action.do === "carry") now.carried.size > 0 ? now.carry(id, action.by) : now.shift(id, action.by);
    else if (action.do === "pick") now.pick(id);
    else if (action.do === "drop") now.drop(id);
    else if (action.do === "cancel") now.cancel();
    else if (action.do === "select" || action.do === "range") now.select(id, action.do === "range");
    else if (action.do === "delete") now.remove(now.group(id));
    else if (action.do === "turn") now.turn(now.group(id));
    else now.undo();
  }

  // The same object for every card, so that none of them draws again for nothing.
  const handlers = useRef<Handlers>(null);
  handlers.current ??= {
    onPress: (id, isRange) => { if (!drag.hasDragged.current && latest.current.carried.size === 0) latest.current.select(id, isRange); },
    onKey: (id, event) => keyed.current(id, event),
    onDrag: (event, id) => dragged.current(event, id),
    onFocus: (id) => latest.current.setActive(id),
    onTurn: (id) => latest.current.turn(new Set([id])),
    onRemove: (id) => { wanted.current = true; latest.current.remove(new Set([id])); },
  };
  const keyed = useRef(onKey);
  keyed.current = onKey;
  const dragged = useRef(drag.start);
  dragged.current = drag.start;

  return (
    <ol ref={grid} className="arrange-grid">
      {list.map((sheet, i) => {
        const source = sources.get(sheet.source)!;
        return (
          <PageCard
            key={sheet.id}
            sheet={sheet}
            pdf={source.pdf}
            place={i + 1}
            label={labelOf(sheet)}
            file={sources.size > 1 ? { name: source.name, color: (sheet.source - 1) % COLORS } : null}
            isSelected={selected.has(sheet.id)}
            isCarried={carried.has(sheet.id)}
            isActive={sheet.id === (active ?? list[0].id)}
            handlers={handlers.current!}
          />
        );
      })}
    </ol>
  );
}
