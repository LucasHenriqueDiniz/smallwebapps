/** The marathons, each drawn as the evening it was: the covers in order, and a mark for every video on the clock. */
import { useMemo } from "react";
import { longestChannelRun, marathons, MAX_PAUSE_MINUTES, type Sitting } from "../sittings";
import { clockTime, count, day, dayWithWeekday, duration, number } from "./format";
import { Cover } from "./art/pictures";
import { Section, TipLayer, VideoLine } from "./parts";
import type { Scope } from "./scope";

const SHOWN = 3;

function Marathon({ sitting: { views, minutes, topChannel } }: { sitting: Sitting }) {
  const [first, last] = [views[0], views[views.length - 1]];
  const start = first.entry.time.getTime();
  const length = Math.max(1, last.entry.time.getTime() - start);
  return (
    <li className="tt-marathon">
      <h4>{dayWithWeekday(first.local.day)}</h4>
      <p>
        <strong>{count(views.length, "video")}</strong> opened in {duration(minutes)}
        {topChannel && topChannel.count > 1 && <>, {topChannel.count === views.length ? "all" : `${number(topChannel.count)} of them`} from {topChannel.label}</>}.
      </p>
      <ol className="tt-strip" tabIndex={0} aria-label="Covers, in the order they were opened">
        {views.map(({ entry }, i) => <li key={i} title={entry.title}><Cover video={entry} /></li>)}
      </ol>
      <TipLayer className="tt-track">
        {views.map(({ entry, local }, i) => (
          <i
            key={i}
            style={{ left: `${((entry.time.getTime() - start) / length) * 100}%` }}
            data-on={entry.channel === topChannel?.label || undefined}
            data-tip={`${clockTime(local)}: ${entry.title}`}
          />
        ))}
      </TipLayer>
      <div className="tt-track-ends"><span>{clockTime(first.local)}</span><span>{clockTime(last.local)}</span></div>
      <details className="tt-table">
        <summary>What was playing</summary>
        <ol className="tt-list">
          {views.map(({ entry, local }, i) => (
            <li key={i}><time>{clockTime(local)}</time><VideoLine entry={entry} /></li>
          ))}
        </ol>
      </details>
    </li>
  );
}

export function SittingsSection({ scope }: { scope: Scope }) {
  const longest = useMemo(() => marathons(scope.stamped, SHOWN), [scope]);
  const run = useMemo(() => longestChannelRun(scope.stamped), [scope]);
  if (longest.length === 0) return null;
  return (
    <Section
      id="marathons"
      title="Your marathons"
      intro={`Videos opened one after another, never more than ${MAX_PAUSE_MINUTES} minutes apart. The time runs from the first one opened to the last one opened, because the file does not say when you stopped watching.`}
    >
      <ol className="tt-marathons">{longest.map((sitting) => <Marathon key={sitting.views[0].entry.time.getTime()} sitting={sitting} />)}</ol>
      {run && (
        <p className="tt-note">
          The longest run of a single channel was <strong>{number(run.views.length)} videos in a row from {run.channel}</strong>, starting on {day(run.views[0].local.day)}, with nothing else opened in between.
        </p>
      )}
    </Section>
  );
}
