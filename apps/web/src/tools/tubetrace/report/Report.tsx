/**
 * Everything the file can prove, on one page. The year picked at the top scopes
 * each section but two: phases and year against year only make sense whole.
 */
import { useEffect, useMemo, useState } from "react";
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
  ["years", "Year vs year"],
] as const;

type Props = { all: StampedEntry[]; isExample: boolean };

function YearPicker({ years, year, onPick }: { years: number[]; year: number | null; onPick: (year: number | null) => void }) {
  return (
    <div className="tt-years-bar" role="group" aria-label="Year">
      {[...years, null].map((option) => (
        <button key={option ?? "all"} type="button" aria-pressed={option === year} onClick={() => onPick(option)}>
          {option ?? "Every year"}
        </button>
      ))}
    </div>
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

export function Report({ all, isExample }: Props) {
  const years = useMemo(() => yearsIn(all), [all]);
  const [year, setYear] = useState<number | null>(years[0] ?? null);
  const [today, setToday] = useState({ month: all[all.length - 1].local.month, date: 1 });
  const scope = useMemo(() => scopeOf(all, years, year), [all, years, year]);
  const whole = useMemo(() => scopeOf(all, years, null), [all, years]);

  // Read after mounting: the page is built ahead of time, on another day.
  useEffect(() => {
    const now = new Date();
    setToday({ month: now.getMonth(), date: now.getDate() });
  }, []);

  return (
    <ExampleContext.Provider value={isExample}>
      <div className="tt-report">
        <div className="tt-bar">
          <YearPicker years={years} year={year} onPick={setYear} />
          <nav aria-label="Parts of the report">
            {JUMPS.map(([id, label]) => <a key={id} href={`#tt-${id}`}>{label}</a>)}
          </nav>
        </div>
        <YearCard scope={scope} />
        <CalendarSection scope={scope} years={years} />
        <ClockSection scope={scope} />
        <PhasesSection all={all} />
        <ChannelsSection scope={scope} whole={whole} />
        <SittingsSection scope={scope} />
        <VideosSection scope={scope} all={all} today={today} />
        <YearsSection all={all} />
        <LatestVideos all={all} />
      </div>
    </ExampleContext.Provider>
  );
}
