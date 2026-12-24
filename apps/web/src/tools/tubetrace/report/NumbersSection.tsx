/** The year in plain numbers, for whoever wants the count behind the posters. */
import { useMemo } from "react";
import { recapForYear } from "../recap";
import { differentVideos, isMusic } from "../videos";
import { Cover } from "./art/pictures";
import { count, day, hour, number, percent } from "./format";
import { Fact, Section, VideoTitle } from "./parts";
import type { Scope } from "./scope";

export function NumbersSection({ scope: { stamped, clock, channels, year } }: { scope: Scope }) {
  const recap = useMemo(() => (year === null ? null : recapForYear(stamped, year)), [stamped, year]);
  const different = useMemo(() => differentVideos(stamped), [stamped]);
  const music = useMemo(() => stamped.filter(isMusic).length, [stamped]);
  const ends = [
    { view: stamped[0], name: `First video${year === null ? " in the file" : ` of ${year}`}` },
    { view: stamped[stamped.length - 1], name: "Last one" },
  ];
  return (
    <Section id="numbers" title={year === null ? "Every year in numbers" : `${year} in numbers`} intro="Counts of videos opened. The file does not say how long any of them played, so there are no hours watched.">
      <dl className="tt-facts tt-facts-row">
        <Fact value={number(stamped.length)}>{stamped.length === 1 ? "Video opened" : "Videos opened"}</Fact>
        <Fact value={number(different)}>Different videos. The other {number(stamped.length - different)} were repeats, or removed videos with no link.</Fact>
        <Fact value={number(channels.length)}>{channels.length === 1 ? "Channel" : "Channels"}</Fact>
        {recap && <Fact value={recap.busiestMonth.label}>Busiest month, with {count(recap.busiestMonth.count, "video")}</Fact>}
        <Fact value={clock.peakWeekdayName}>Busiest weekday, with {count(clock.weekdays[clock.peakWeekday], "video")}</Fact>
        <Fact value={hour(clock.peakHour)}>Peak hour, with {count(clock.hours[clock.peakHour], "video")}</Fact>
        {music > 0 && <Fact value={percent(music, stamped.length)}>Opened in YouTube Music</Fact>}
      </dl>
      <div className="tt-ends">
        {ends.map(({ view, name }) => (
          <div key={name}>
            <Cover video={view.entry} />
            <p><small>{name}, {day(view.local.day)}</small><VideoTitle entry={view.entry} /></p>
          </div>
        ))}
      </div>
    </Section>
  );
}
