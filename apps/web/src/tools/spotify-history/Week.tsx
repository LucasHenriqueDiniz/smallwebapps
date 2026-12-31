/** The hours of the week, the brighter the more was heard. */
import { Fragment, useMemo } from "react";
import { shade } from "./Months";
import type { History } from "./history";
import { busiest, useRoving } from "./roving";
import type { Scope } from "./scope";
import { TableView } from "./TableView";
import { weekOf } from "./time";
import { hourOfDay, length, WEEKDAYS } from "./words";

const HOURS = 24;
const AXIS = [0, 6, 12, 18];

export function Week({ history, scope }: { history: History; scope: Scope }) {
  const week = useMemo(() => weekOf(history, scope.plays), [history, scope]);
  const { at, onKeyDown, cell } = useRoving(WEEKDAYS.length * HOURS, HOURS, busiest(week.flat()));
  const max = Math.max(1, ...week.flat());
  const [day, hour] = [Math.floor(at / HOURS), at % HOURS];
  const name = (weekday: number, h: number) => `${WEEKDAYS[weekday]} at ${hourOfDay(h)}: ${length(week[weekday][h])}`;
  return (
    <section className="sh-card" data-result aria-labelledby="sh-week">
      <h3 id="sh-week">Your week by the hour</h3>
      <p className="sh-readout"><strong>{length(week[day][hour])}</strong> on {WEEKDAYS[day]}s from {hourOfDay(hour)}</p>
      <div className="sh-week" role="group" aria-label="Time listened by weekday and hour" onKeyDown={onKeyDown}>
        {week.map((row, weekday) => (
          <Fragment key={weekday}>
            <span className="sh-axis">{WEEKDAYS[weekday].slice(0, 3)}</span>
            {row.map((ms, h) => <button key={h} {...cell(weekday * HOURS + h)} className="sh-hour" data-shade={shade(ms, max)} aria-label={name(weekday, h)} />)}
          </Fragment>
        ))}
        {AXIS.map((h) => <span key={h} className="sh-axis" aria-hidden="true" style={{ gridColumn: `${h + 2} / span 6` }}>{hourOfDay(h)}</span>)}
      </div>
      <p className="sh-small">By the time each play ended, in this device's time zone.</p>
      <TableView head={["Hour", ...WEEKDAYS]} rows={() => Array.from({ length: HOURS }, (_, h) => [hourOfDay(h), ...week.map((row) => length(row[h]))])} />
    </section>
  );
}
