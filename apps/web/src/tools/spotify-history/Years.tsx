/** The year everything below is about, and what of it the file holds. */
import { PRIVATE, type History } from "./history";
import { msOf, partOfYear, unranked, type Scope, type Totals } from "./scope";
import { count, length, MONTHS, number } from "./words";

type Props = {
  history: History;
  years: number[];
  scope: Scope;
  totals: Totals;
  onYear: (year: number | null) => void;
  picked: number | null;
  withPrivate: boolean;
  onPrivate: (withPrivate: boolean) => void;
};

function partNote(history: History, scope: Scope, year: number): string {
  const part = partOfYear(history, scope.videos.length > 0 ? Int32Array.from([...scope.plays, ...scope.videos]) : scope.plays);
  if (!part) return "";
  const [from, to] = part.map((month) => MONTHS[month]);
  return `Your files have ${from === to ? from : `${from} to ${to}`} of ${year}.`;
}

/** What is played but cannot be in a ranking, said once. */
function apart(history: History, scope: Scope): string[] {
  const { bookMs, unnamed } = unranked(history, scope.plays);
  return [
    scope.videos.length > 0 && `Videos, counted apart: ${count(scope.videos.length, "play")}, ${length(msOf(history, scope.videos))}.`,
    bookMs > 0 && `Audiobooks are in the hours and in no ranking: ${length(bookMs)}.`,
    unnamed > 0 && `${count(unnamed, "play has", "plays have")} no name in the file. Their time counts.`,
  ].filter((line): line is string => Boolean(line));
}

export function Years({ history, years, scope, totals, onYear, picked, withPrivate, onPrivate }: Props) {
  const secret = history.flags.reduce((sum, flags) => sum + (flags & PRIVATE), 0);
  const note = scope.year === null ? "" : partNote(history, scope, scope.year);
  return (
    <section className="sh-years" data-result aria-label="Year">
      <div role="group" aria-label="Pick a year">
        {[null, ...years].map((year) => <button key={year ?? "all"} type="button" aria-pressed={year === picked} onClick={() => onYear(year)}>{year ?? "All"}</button>)}
      </div>
      <p className="sh-scope" aria-live="polite"><strong>{scope.year ?? "All years"}:</strong> {length(totals.ms)} in {count(totals.plays, "play")}. {note}</p>
      {secret > 0 && (
        <label className="sh-check">
          <input type="checkbox" checked={withPrivate} onChange={(event) => onPrivate(event.target.checked)} />
          Count private sessions too ({number(secret)} in your files)
        </label>
      )}
      {apart(history, scope).map((line) => <p key={line} className="sh-small">{line}</p>)}
    </section>
  );
}
