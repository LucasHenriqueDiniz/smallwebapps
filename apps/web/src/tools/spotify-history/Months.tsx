/** Time listened month by month: bars for one year, a square for every month of all of them. */
import { useMemo, type CSSProperties } from "react";
import { busiest, useRoving } from "./roving";
import { TableView } from "./TableView";
import type { History } from "./history";
import type { Scope } from "./scope";
import { monthsOf, type Month } from "./time";
import { length, MONTHS } from "./words";

const SHADES = 5;

export const shade = (value: number, max: number) => (value === 0 ? 0 : Math.max(1, Math.ceil((value / max) * SHADES)));

const label = ({ year, month }: Month) => `${MONTHS[month]} ${year}`;

export function Months({ history, scope }: { history: History; scope: Scope }) {
  const months = useMemo(() => monthsOf(history, scope.plays, scope.year), [history, scope]);
  const isWhole = scope.year === null;
  // For all the years the squares start at January, so each row is a year.
  const lead = isWhole ? (months[0]?.month ?? 0) : 0;
  const { at, onKeyDown, cell } = useRoving(months.length, isWhole ? 12 : months.length, busiest(months.map(({ ms }) => ms)));
  const max = Math.max(1, ...months.map(({ ms }) => ms));
  const picked = months[at];
  if (!picked) return null;
  return (
    <section className="sh-card" data-result aria-labelledby="sh-months">
      <h3 id="sh-months">Month by month</h3>
      <p className="sh-readout"><strong>{length(picked.ms)}</strong> in {label(picked)}</p>
      <div className={isWhole ? "sh-years-grid" : "sh-bars"} role="group" aria-label="Time listened by month" onKeyDown={onKeyDown}>
        {isWhole && <span />}
        {isWhole && MONTHS.map((month) => <span key={month} className="sh-axis" aria-hidden="true">{month[0]}</span>)}
        {months.map((month, i) => [
          isWhole && (i === 0 || month.month === 0) && <span key={`y${month.year}`} className="sh-axis sh-axis-year" style={{ gridColumn: 1 }}>{month.year}</span>,
          <button key={label(month)} {...cell(i)} className="sh-month" aria-label={`${label(month)}: ${length(month.ms)}`} data-shade={shade(month.ms, max)} style={isWhole ? { gridColumnStart: i === 0 ? lead + 2 : month.month + 2 } : { "--height": month.ms / max } as CSSProperties}>
            {!isWhole && <><i /><span aria-hidden="true">{MONTHS[month.month].slice(0, 3)}</span></>}
          </button>,
        ])}
      </div>
      <TableView head={["Month", "Time", "Minutes"]} rows={() => months.map((month) => [label(month), length(month.ms), String(Math.round(month.ms / 60_000))])} />
    </section>
  );
}
