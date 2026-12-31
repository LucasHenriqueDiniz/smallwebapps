/** The report: everything in numbers, then one year or all of them. */
import { memo, useDeferredValue, useMemo, useState } from "react";
import { DeepCards } from "./DeepCards";
import { EXTENDED, type History } from "./history";
import { Months } from "./Months";
import { PosterCard } from "./PosterCard";
import type { Measure } from "./rank";
import { Saves } from "./Saves";
import { has, scopeOf, totalsOf, yearsOf, type Scope } from "./scope";
import { Summary } from "./Summary";
import { TopLists } from "./TopLists";
import { Week } from "./Week";
import { Years } from "./Years";

type PartsProps = { history: History; scope: Scope; whole: Scope; withPrivate: boolean; isExample: boolean };

/** What is under the first screen. It is drawn after it, a part at a time. */
const Parts = memo(function Parts({ history, scope, whole, withPrivate, isExample }: PartsProps) {
  const isLong = useMemo(() => has(history, EXTENDED), [history]);
  return (
    <>
      <Months key={scope.year ?? "all"} history={history} scope={scope} />
      <Week key={`week-${scope.year}`} history={history} scope={scope} />
      {isLong ? <DeepCards history={history} scope={scope} whole={whole} withPrivate={withPrivate} /> : (
        <p className="sh-card" data-result>This is the short export: the past year, with no albums. Ask Spotify for the extended streaming history and drop it here to see every year, your albums, the songs you skip and the artists you left behind.</p>
      )}
      <PosterCard history={history} scope={scope} isExample={isExample} />
    </>
  );
});

export function Report({ history, isExample }: { history: History; isExample: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [withPrivate, setWithPrivate] = useState(false);
  const [measure, setMeasure] = useState<Measure>("time");
  // The button answers at once; a long history is counted right after.
  const wanted = useDeferredValue(picked);
  const isWhole = useDeferredValue(true, false);
  const whole = useMemo(() => scopeOf(history, null, withPrivate), [history, withPrivate]);
  const years = useMemo(() => yearsOf(history, whole), [history, whole]);
  // A year of private sessions only goes away when they are left out again.
  const year = wanted !== null && years.includes(wanted) ? wanted : null;
  const everything = useMemo(() => totalsOf(history, whole.plays), [history, whole]);
  const scope = useMemo(() => (year === null ? whole : scopeOf(history, year, withPrivate)), [history, whole, year, withPrivate]);
  const totals = useMemo(() => totalsOf(history, scope.plays), [history, scope]);
  const isEmpty = scope.plays.length === 0;

  return (
    <div className="sh-report" aria-busy={picked !== wanted}>
      <Summary history={history} totals={everything} />
      <Years history={history} years={years} scope={scope} totals={totals} picked={picked !== null && years.includes(picked) ? picked : null} onYear={setPicked} withPrivate={withPrivate} onPrivate={setWithPrivate} />
      {isEmpty ? <p className="sh-card sh-nothing">Nothing to count here.</p> : <TopLists history={history} plays={scope.plays} measure={measure} onMeasure={setMeasure} />}
      {!isEmpty && isWhole && <Parts history={history} scope={scope} whole={whole} withPrivate={withPrivate} isExample={isExample} />}
      <Saves history={history} scope={scope} measure={measure} />
    </div>
  );
}
