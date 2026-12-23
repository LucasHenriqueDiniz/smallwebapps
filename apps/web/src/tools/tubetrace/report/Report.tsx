/**
 * Everything the file can prove, on one page. The year picked at the top scopes
 * each section but two: phases and year against year only make sense whole.
 */
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { yearsIn, type StampedEntry } from "../recap";
import { CalendarSection } from "./CalendarSection";
import { ChannelsSection } from "./ChannelsSection";
import { ClockSection } from "./ClockSection";
import { clockTime, dayWithWeekday } from "./format";
import { channelName, ExampleContext, Section, VideoTitle } from "./parts";
import { PhasesSection } from "./PhasesSection";
import { scopeOf } from "./scope";
import { SittingsSection } from "./SittingsSection";
import { VideosSection } from "./VideosSection";
import { YearCard } from "./YearCard";
import { YearsSection } from "./YearsSection";

const LATEST = 5;
const JUMPS = [
  ["recap", "Recap"],
  ["calendar", "Calendar"],
  ["clock", "Hours"],
  ["phases", "Phases"],
  ["channels", "Channels"],
  ["marathons", "Marathons"],
  ["videos", "Rewatched"],
  ["years", "Years"],
] as const;

type YearProps = { years: number[]; year: number | null; onPick: (year: number | null) => void };

const yearLabel = (year: number | null) => year ?? "Every year";

/** Buttons where there is room, a select on a phone, where the row belongs to the parts of the report. */
function YearPicker({ years, year, onPick }: YearProps) {
  const options = [...years, null];
  return (
    <>
      <div className="tt-years-bar" role="group" aria-label="Year">
        {options.map((option) => (
          <button key={yearLabel(option)} type="button" aria-pressed={option === year} onClick={() => onPick(option)}>{yearLabel(option)}</button>
        ))}
      </div>
      <select className="tt-year-select" aria-label="Year" value={year ?? ""} onChange={(event) => onPick(event.target.value ? Number(event.target.value) : null)}>
        {options.map((option) => <option key={yearLabel(option)} value={option ?? ""}>{yearLabel(option)}</option>)}
      </select>
    </>
  );
}

/** The parts of the report, with the one on screen marked and kept in view in its own row. */
function Jumps() {
  const row = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState<string>(JUMPS[0][0]);

  useEffect(() => {
    const watcher = new IntersectionObserver(
      (entries) => {
        const seen = entries.find((entry) => entry.isIntersecting);
        if (seen) setCurrent(seen.target.id.replace("tt-", ""));
      },
      { rootMargin: "-25% 0px -70% 0px" },
    );
    for (const [id] of JUMPS) {
      const part = document.getElementById(`tt-${id}`);
      if (part) watcher.observe(part);
    }
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const link = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (row.current && link) row.current.scrollTo({ left: link.offsetLeft - (row.current.clientWidth - link.offsetWidth) / 2 });
  }, [current]);

  return (
    <nav aria-label="Parts of the report" ref={row}>
      {JUMPS.map(([id, label]) => <a key={id} href={`#tt-${id}`} aria-current={id === current || undefined}>{label}</a>)}
    </nav>
  );
}

function LatestVideos({ all }: { all: StampedEntry[] }) {
  return (
    <Section id="latest" title="The last five in the file" intro="A quick way to check the file is yours and up to date.">
      <ol className="tt-list tt-list-wide">
        {all.slice(-LATEST).reverse().map(({ entry, local }, i) => (
          <li key={i}>
            <time>{dayWithWeekday(local.day)}, {clockTime(local)}</time>
            <span><VideoTitle entry={entry} /><small>{channelName(entry.channel)}</small></span>
          </li>
        ))}
      </ol>
      <p className="tt-small">
        Counts views of YouTube and YouTube Music together, and leaves ads out. There are no hours watched: Takeout records when each video was opened, not how long it played.
      </p>
    </Section>
  );
}

type PartsProps = { all: StampedEntry[]; years: number[]; year: number | null };

const Parts = memo(function Parts({ all, years, year }: PartsProps) {
  const [today, setToday] = useState({ month: all[all.length - 1].local.month, date: 1 });
  const scope = useMemo(() => scopeOf(all, years, year), [all, years, year]);
  const whole = useMemo(() => scopeOf(all, years, null), [all, years]);

  // Read after mounting: the page is built ahead of time, on another day.
  useEffect(() => {
    const now = new Date();
    setToday({ month: now.getMonth(), date: now.getDate() });
  }, []);

  return (
    <>
      <YearCard scope={scope} />
      <CalendarSection scope={scope} years={years} />
      <ClockSection scope={scope} />
      <PhasesSection all={all} />
      <ChannelsSection scope={scope} whole={whole} />
      <SittingsSection scope={scope} />
      <VideosSection scope={scope} all={all} today={today} />
      <YearsSection all={all} />
      <LatestVideos all={all} />
    </>
  );
});

export function Report({ all, isExample }: { all: StampedEntry[]; isExample: boolean }) {
  const years = useMemo(() => yearsIn(all), [all]);
  const [year, setYear] = useState<number | null>(years[0] ?? null);
  // The bar answers at once; the parts follow when a long history has been counted again.
  const drawnYear = useDeferredValue(year);

  return (
    <ExampleContext.Provider value={isExample}>
      <div className="tt-report">
        <div className="tt-bar">
          <YearPicker years={years} year={year} onPick={setYear} />
          <Jumps />
        </div>
        <div aria-busy={year !== drawnYear}>
          <Parts all={all} years={years} year={drawnYear} />
        </div>
      </div>
    </ExampleContext.Provider>
  );
}
