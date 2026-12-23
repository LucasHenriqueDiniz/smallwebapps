/**
 * The look at what comes out of a file. ToolMount renders it at build time and
 * hands it to the tool as HTML, so the browser does not count 5,794 invented
 * videos before the visitor has asked for anything.
 */
import { ArrowRight } from "lucide-react";
import { countByDay, historyGrid, shadeOf } from "../calendar";
import { readPhases } from "../phases";
import { stampEntries, yearsIn, type StampedEntry } from "../recap";
import { SAMPLE_TIME_ZONE, sampleHistory } from "../sample";
import { ClockGrid } from "./ClockSection";
import { number } from "./format";
import { scopeOf } from "./scope";

const PEEK_PHASES = 5;

function MiniCalendar({ all }: { all: StampedEntry[] }) {
  const grid = historyGrid(countByDay(all), yearsIn(all));
  return (
    <div className="tt-mini-calendar">
      {grid.cells.map((cell) => <i key={cell.from} style={{ gridColumn: cell.column + 1, gridRow: cell.row + 1 }} data-shade={shadeOf(cell.count, grid.steps)} />)}
    </div>
  );
}

function MiniPhases({ all }: { all: StampedEntry[] }) {
  const { rows } = readPhases(all, PEEK_PHASES);
  const max = Math.max(...rows.flatMap(({ months }) => months));
  return (
    <div className="tt-mini-phases">
      {rows.map(({ channel, months }) => (
        <div key={channel}>
          <span>{channel}</span>
          <div className="tt-wave">{months.map((value, i) => <span key={i}><i style={{ height: `${(value / max) * 100}%` }} data-on /></span>)}</div>
        </div>
      ))}
    </div>
  );
}

/** Three of the report's own charts, drawn from the example, so the empty page shows what a file turns into. */
export function Peek() {
  const example = stampEntries(sampleHistory(), SAMPLE_TIME_ZONE);
  const whole = scopeOf(example, yearsIn(example), null);
  return (
    <div className="tt-peek">
      <header>
        <h2>What comes out of the file</h2>
        <p><span className="sticker">Example, invented</span> {number(example.length)} videos nobody watched, run through the same code as yours.</p>
      </header>
      <figure><MiniCalendar all={example} /><figcaption>Every week of six years. You can open any of them.</figcaption></figure>
      <figure className="tt-night"><ClockGrid clock={whole.clock} /><figcaption>The hours you watch, weekday by weekday.</figcaption></figure>
      <figure><MiniPhases all={example} /><figcaption>The channels you fell for, and when it wore off.</figcaption></figure>
      <a className="btn" href="#example">Open the whole example <ArrowRight size={19} aria-hidden="true" /></a>
    </div>
  );
}
