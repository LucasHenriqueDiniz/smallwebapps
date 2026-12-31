/** The whole history in five numbers, before any year is picked. */
import type { History } from "./history";
import type { Totals } from "./scope";
import { dayName, number } from "./words";

export function Summary({ history, totals }: { history: History; totals: Totals }) {
  const hours = totals.ms / 3_600_000;
  const first = totals.first === null ? null : history.items[history.item[totals.first]];
  const facts: [string, string][] = [
    [hours < 10 ? hours.toFixed(1) : number(Math.round(hours)), "hours played"],
    [number(totals.songs), "different songs"],
    [number(totals.artists), "artists"],
    [number(totals.days), "days with music"],
  ];
  return (
    <section className="sh-summary" data-result aria-label="Everything in your history">
      <ul>{facts.map(([value, label]) => <li key={label}><strong>{value}</strong> <span>{label}</span></li>)}</ul>
      {first && (
        <p><span>First song of all</span> <strong>{first.title}</strong>{history.names[first.by] && ` by ${history.names[first.by]}`}, {dayName(history.day[totals.first!])}</p>
      )}
    </section>
  );
}
