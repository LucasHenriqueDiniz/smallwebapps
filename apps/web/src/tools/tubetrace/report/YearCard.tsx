/** The recap: one year, or the whole file, on a card that can be saved as an image. */
import { useContext, useMemo, useState } from "react";
import { recapForYear, type StampedEntry } from "../recap";
import { isMusic, differentVideos } from "../videos";
import { count, day, hour, number, percent } from "./format";
import { ExampleContext, Fact, VideoTitle } from "./parts";
import type { Scope } from "./scope";
import { saveCardImage } from "./year-card-image";

const TOP = 5;

/** The shape of the year, a bar a month, or of the whole file, a bar a year. The calendar below has the numbers. */
function CardShape({ stamped, year }: { stamped: StampedEntry[]; year: number | null }) {
  const firstYear = stamped[0].local.year;
  const length = year === null ? stamped[stamped.length - 1].local.year - firstYear + 1 : 12;
  const bars = new Array<number>(length).fill(0);
  for (const { local } of stamped) bars[year === null ? local.year - firstYear : local.month] += 1;
  const max = Math.max(...bars);
  return (
    <div className="tt-card-shape" aria-hidden="true">
      <div>{bars.map((value, i) => <i key={i} style={{ height: `${(value / max) * 100}%` }} />)}</div>
      by {year === null ? "year" : "month"}
    </div>
  );
}

export function YearCard({ scope }: { scope: Scope }) {
  const isExample = useContext(ExampleContext);
  const [failed, setFailed] = useState(false);
  const { stamped, clock, channels, year, label } = scope;
  const recap = useMemo(() => (year === null ? null : recapForYear(stamped, year)), [stamped, year]);
  const top = channels.slice(0, TOP).map(({ channel, views }) => ({ label: channel, count: views.length }));
  const different = useMemo(() => differentVideos(stamped), [stamped]);
  const music = useMemo(() => stamped.filter(isMusic).length, [stamped]);
  const first = stamped[0];
  const last = stamped[stamped.length - 1];
  const title = year === null ? "Your YouTube so far" : `Your ${year} on YouTube`;

  async function save() {
    const facts = [
      ["Channels", number(channels.length)],
      ["Busiest weekday", clock.peakWeekdayName],
      ["Peak hour", hour(clock.peakHour)],
    ] as [string, string][];
    setFailed(!(await saveCardImage({ title, label, views: stamped.length, top, facts, isExample })));
  }

  return (
    <section id="tt-recap" className="tt-recap" aria-labelledby="tt-recap-title">
      <div className="tt-card">
        <h3 id="tt-recap-title">{title}</h3>
        <div className="tt-card-head">
          <p className="tt-card-views"><strong>{number(stamped.length)}</strong> {stamped.length === 1 ? "video" : "videos"} opened</p>
          <CardShape stamped={stamped} year={year} />
        </div>
        <ol className="tt-card-top" aria-label="Top channels">
          {top.map((item) => (
            <li key={item.label}>
              <span className="tt-card-bar" style={{ width: `${(item.count / top[0].count) * 100}%` }} aria-hidden="true" />
              <span className="tt-card-name">{item.label}</span>
              <span>{number(item.count)}</span>
            </li>
          ))}
        </ol>
        <div className="tt-card-foot">
          <button type="button" className="tt-card-save" onClick={save}>Save as an image</button>
          {isExample && <span className="sticker">Example, invented</span>}
        </div>
        {failed && <p role="alert">This browser could not make the image. A screenshot of the card works too.</p>}
      </div>

      <dl className="tt-facts">
        <Fact value={number(different)}>Different videos. The other {number(stamped.length - different)} were repeats, or removed videos with no link.</Fact>
        <Fact value={number(channels.length)}>{channels.length === 1 ? "Channel" : "Channels"}</Fact>
        {recap && <Fact value={recap.busiestMonth.label}>Busiest month, with {count(recap.busiestMonth.count, "video")}</Fact>}
        <Fact value={clock.peakWeekdayName}>Busiest weekday, with {count(clock.weekdays[clock.peakWeekday], "video")}</Fact>
        <Fact value={hour(clock.peakHour)}>Peak hour, with {count(clock.hours[clock.peakHour], "video")}</Fact>
        {music > 0 && <Fact value={percent(music, stamped.length)}>Opened in YouTube Music</Fact>}
        <div className="tt-fact tt-fact-wide">
          <dt>First video{year === null ? " in the file" : ` of ${year}`}, {day(first.local.day)}</dt>
          <dd><VideoTitle entry={first.entry} /></dd>
        </div>
        <div className="tt-fact tt-fact-wide">
          <dt>Last one, {day(last.local.day)}</dt>
          <dd><VideoTitle entry={last.entry} /></dd>
        </div>
      </dl>
    </section>
  );
}
