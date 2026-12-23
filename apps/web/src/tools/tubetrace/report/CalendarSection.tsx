/** Every day of the file as a square, and what was opened on the one you pick. */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { busiestDay, countByDay, dateOfDay, historyGrid, longestSilence, longestStreak, shadeOf, yearGrid, type Cell, type Grid } from "../calendar";
import { MONTH_NAMES, type StampedEntry } from "../recap";
import { clockTime, count, day, daySpan, dayWithWeekday, number } from "./format";
import { channelName, Fact, Section, TableView, TipLayer, VideoTitle } from "./parts";
import type { Scope } from "./scope";

const LIST_START = 8;
const MOVES: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const cellName = ({ from, to }: Cell) => (from === to ? dayWithWeekday(from) : daySpan(from, to));

/** The first column of each month, for the labels over the grid. */
function monthMarks({ cells }: Grid): { column: number; label: string }[] {
  const marks = new Map<number, number>();
  for (const { from, column } of cells) {
    const month = dateOfDay(from).getUTCMonth();
    if (!marks.has(month)) marks.set(month, column);
  }
  return [...marks].map(([month, column]) => ({ column, label: MONTH_NAMES[month].slice(0, 3) }));
}

function CalendarGrid({ grid, picked, onPick }: { grid: Grid; picked: Cell; onPick: (cell: Cell) => void }) {
  const box = useRef<HTMLDivElement>(null);
  // A phone shows half a year at a time, so the grid opens on the day that is picked.
  useEffect(() => {
    const scroller = box.current?.closest(".tt-calendar-scroll");
    const cell = box.current?.querySelector('[aria-pressed="true"]');
    if (scroller && cell) scroller.scrollLeft += cell.getBoundingClientRect().left - scroller.getBoundingClientRect().left - scroller.clientWidth / 2;
  }, [grid]);
  function move(event: KeyboardEvent) {
    const step = MOVES[event.key];
    const next = step && grid.cells.find(({ column, row }) => column === picked.column + step[0] && row === picked.row + step[1]);
    if (!next) return;
    event.preventDefault();
    onPick(next);
    box.current?.querySelector<HTMLElement>(`[data-from="${next.from}"]`)?.focus();
  }
  return (
    <TipLayer className="tt-calendar-scroll">
      <div className="tt-calendar" style={{ "--columns": grid.columns } as CSSProperties} ref={box} onKeyDown={move} role="group" aria-label="Pick a date">
        {monthMarks(grid).map(({ column, label }) => (
          <span key={label} className="tt-calendar-month" style={{ gridColumn: column + 2 }}>{label}</span>
        ))}
        {grid.rows.map((label, row) => (
          <span key={label} className="tt-calendar-row" style={{ gridRow: row + 2 }}>{label}</span>
        ))}
        {grid.cells.map((cell) => (
          <button
            key={cell.from}
            type="button"
            className="tt-cell"
            style={{ gridColumn: cell.column + 2, gridRow: cell.row + 2 }}
            data-shade={shadeOf(cell.count, grid.steps)}
            data-from={cell.from}
            data-tip={`${cellName(cell)}: ${count(cell.count, "video")}`}
            aria-label={`${cellName(cell)}: ${count(cell.count, "video")}`}
            aria-pressed={cell.from === picked.from}
            tabIndex={cell.from === picked.from ? 0 : -1}
            onClick={() => onPick(cell)}
          />
        ))}
      </div>
    </TipLayer>
  );
}

function Legend({ steps }: { steps: number[] }) {
  const range = (step: number, i: number) => {
    const next = steps[i + 1];
    if (next === undefined) return `${number(step)} or more`;
    return next - step === 1 ? number(step) : `${number(step)} to ${number(next - 1)}`;
  };
  return (
    <ul className="tt-legend" aria-label="Videos per square">
      <li><i data-shade={0} />none</li>
      {steps.map((step, i) => <li key={step}><i data-shade={i + 1} />{range(step, i)}</li>)}
    </ul>
  );
}

function OpenedThen({ cell, views }: { cell: Cell; views: StampedEntry[] }) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [cell]);
  const shown = all ? views : views.slice(0, LIST_START);
  return (
    <div className="tt-day" aria-live="polite">
      <h4>{cellName(cell)}<span>{count(views.length, "video")}</span></h4>
      {views.length === 0 && <p>Nothing in the file for {cell.from === cell.to ? "this day" : "this week"}.</p>}
      <ol>
        {shown.map(({ entry, local }, i) => (
          <li key={`${entry.time.getTime()}-${i}`}>
            <time>{cell.from === cell.to ? clockTime(local) : day(local.day).replace(/, \d{4}$/, "")}</time>
            <span><VideoTitle entry={entry} /><small>{channelName(entry.channel)}</small></span>
          </li>
        ))}
      </ol>
      {views.length > shown.length && (
        <button type="button" className="tt-more" onClick={() => setAll(true)}>Show all {number(views.length)}</button>
      )}
    </div>
  );
}

export function CalendarSection({ scope, years }: { scope: Scope; years: number[] }) {
  const counts = useMemo(() => countByDay(scope.stamped), [scope]);
  const grid = useMemo(() => (scope.year === null ? historyGrid(counts, years) : yearGrid(counts, scope.year)), [counts, scope, years]);
  const facts = useMemo(() => ({ streak: longestStreak(counts), silence: longestSilence(counts), busiest: busiestDay(counts) }), [counts]);
  const [chosen, setChosen] = useState<Cell | null>(null);
  useEffect(() => setChosen(null), [grid]);

  const busiestCell = useMemo(() => grid.cells.reduce((best, cell) => (cell.count > best.count ? cell : best), grid.cells[0]), [grid]);
  const picked = chosen && grid.cells.includes(chosen) ? chosen : busiestCell;
  const views = useMemo(() => scope.stamped.filter(({ local }) => local.day >= picked.from && local.day <= picked.to), [scope, picked]);
  const unit = scope.year === null ? "week" : "day";

  return (
    <Section id="calendar" title={scope.year === null ? "Every week in the file" : `Every day of ${scope.year}`} intro={`The stronger the red, the more videos. Pick a ${unit} to read what you opened; it starts on your busiest one.`}>
      <CalendarGrid grid={grid} picked={picked} onPick={setChosen} />
      <Legend steps={grid.steps} />
      <div className="tt-split">
        <OpenedThen cell={picked} views={views} />
        <dl className="tt-facts tt-facts-column">
          <Fact value={count(counts.size, "day")}>With at least one video</Fact>
          {facts.streak && <Fact value={`${count(facts.streak.days, "day")} in a row`}>Longest streak, {daySpan(facts.streak.from, facts.streak.to)}</Fact>}
          {facts.busiest && <Fact value={count(facts.busiest.count, "video")}>Busiest day, {dayWithWeekday(facts.busiest.day)}</Fact>}
          {facts.silence && (
            <Fact value={`${count(facts.silence.days, "day")} of nothing`}>
              Longest silence, {daySpan(facts.silence.from, facts.silence.to)}. A holiday, a paused history and a deleted one look the same in the file.
            </Fact>
          )}
        </dl>
      </div>
      <TableView head={[unit === "day" ? "Day" : "Week", "Videos"]} rows={grid.cells.filter((cell) => cell.count > 0).map((cell) => [cellName(cell), cell.count])} />
    </Section>
  );
}
