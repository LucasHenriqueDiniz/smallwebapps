/** Single videos: the ones that kept coming back, the round numbers, and this day in other years. */
import { useMemo } from "react";
import { MONTH_NAMES, type StampedEntry } from "../recap";
import { milestones, mostRewatched, onThisDay } from "../videos";
import { count, day, number, ordinal } from "./format";
import { Cover } from "./art/pictures";
import { channelName, Section, VideoLine, VideoTitle } from "./parts";
import type { Scope } from "./scope";

const SHOWN = 8;
const PER_YEAR = 3;

function Rewatched({ scope }: { scope: Scope }) {
  const videos = useMemo(() => mostRewatched(scope.stamped, SHOWN), [scope]);
  if (videos.length === 0) return <p className="tt-none">No video was opened more than once in {scope.year ?? "this file"}.</p>;
  return (
    <ol className="tt-rewatched">
      {videos.map(({ url, title, channel, count: times, first, last }) => (
        <li key={url}>
          <span className="tt-rewatched-cover"><Cover video={{ title, url, channel }} /><strong>{number(times)}×</strong></span>
          <VideoTitle entry={{ title, url, channel }} />
          <small>{channelName(channel)}. First on {day(first.local.day)}, last on {day(last.local.day)}.</small>
        </li>
      ))}
    </ol>
  );
}

function ThisDay({ all, today }: { all: StampedEntry[]; today: { month: number; date: number } }) {
  const years = useMemo(() => onThisDay(all, today.month, today.date), [all, today]);
  const name = `${MONTH_NAMES[today.month]} ${today.date}`;
  return (
    <div>
      <h4>On {name}, in other years</h4>
      {years.length === 0 && <p className="tt-none">Nothing in the file on a {name}.</p>}
      <ol className="tt-list">
        {years.map(({ year, views }) => (
          <li key={year}>
            <time>{year}</time>
            <span>
              {views.slice(0, PER_YEAR).map(({ entry }, i) => <VideoLine key={i} entry={entry} />)}
              {views.length > PER_YEAR && <small>and {count(views.length - PER_YEAR, "more", "more")}</small>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function VideosSection({ scope, all, today }: { scope: Scope; all: StampedEntry[]; today: { month: number; date: number } }) {
  const marks = useMemo(() => milestones(all), [all]);
  return (
    <Section id="videos" title={scope.year === null ? "Opened again and again" : `Opened again and again in ${scope.year}`} intro="The same video, counted once for every time you opened it. YouTube and YouTube Music count as one.">
      <Rewatched scope={scope} />
      <div className="tt-split tt-split-even tt-split-top">
        <div>
          <h4>Round numbers</h4>
          <ol className="tt-list">
            {marks.map(({ number: position, view }) => (
              <li key={position}>
                <time>{ordinal(position)}</time>
                <VideoLine entry={view.entry}>{channelName(view.entry.channel)}, {day(view.local.day)}</VideoLine>
              </li>
            ))}
          </ol>
        </div>
        <ThisDay all={all} today={today} />
      </div>
    </Section>
  );
}
