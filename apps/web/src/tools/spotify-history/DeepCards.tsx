/** What needs the whole history: a day on repeat, a skip habit, old favourites and artists left behind. */
import { useMemo, type ReactNode } from "react";
import { firstHeard, leftBehind, MANY_PLAYS, mostInADay, mostSkipped } from "./deep";
import type { History } from "./history";
import { rankOf } from "./rank";
import type { Scope } from "./scope";
import { count, dayName, number } from "./words";

const SHOWN = 5;

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="sh-fact" data-result><h4>{title}</h4>{children}</section>;
}

function Song({ history, item }: { history: History; item: number }) {
  const { title, by } = history.items[item];
  return <p className="sh-big"><strong>{title}</strong><span>{history.names[by]}</span></p>;
}

/** `whole` is every year, so a favourite is dated from the first time and not from New Year. */
type Props = { history: History; scope: Scope; whole: Scope; withPrivate: boolean };

export function DeepCards({ history, scope, whole, withPrivate }: Props) {
  const day = useMemo(() => mostInADay(history, scope.plays), [history, scope]);
  const skipped = useMemo(() => mostSkipped(history, scope.plays), [history, scope]);
  const left = useMemo(() => leftBehind(history, scope.year, withPrivate).slice(0, SHOWN), [history, scope.year, withPrivate]);
  const favourites = useMemo(() => {
    const songs = rankOf(history, scope.plays, "songs", "plays").slice(0, SHOWN);
    const first = firstHeard(history, whole.plays, songs.map((row) => row.id));
    return songs.map((row) => ({ ...row, first: first.get(row.id) ?? 0 }));
  }, [history, scope, whole]);

  return (
    <div className="sh-deep">
      {day && <Card title="Most in one day"><Song history={history} item={day.item} /><p>{count(day.times, "play")} on {dayName(day.day)}</p></Card>}
      {skipped && <Card title="Skipped most"><Song history={history} item={skipped.item} /><p>Skipped before 30 seconds {count(skipped.times, "time")}</p></Card>}
      {favourites.length > 0 && (
        <Card title="How old your favourites are">
          <ul>{favourites.map((row) => <li key={row.id}><span><strong>{row.name}</strong> {row.by}</span><small>first heard {dayName(row.first)}</small></li>)}</ul>
        </Card>
      )}
      {left.length > 0 && (
        <Card title="Artists you left behind">
          <ul>{left.map(({ artist, plays, lastDay }) => <li key={artist}><span><strong>{history.names[artist]}</strong> {number(plays)} plays</span><small>last heard {dayName(lastDay)}</small></li>)}</ul>
          <p className="sh-small">{MANY_PLAYS} plays or more, then none for twelve months.</p>
        </Card>
      )}
    </div>
  );
}
