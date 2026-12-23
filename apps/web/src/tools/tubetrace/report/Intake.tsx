/** The way in: the file, how to get one, and a look at what comes out. */
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { countByDay, historyGrid, shadeOf } from "../calendar";
import { readPhases } from "../phases";
import { yearsIn, type StampedEntry } from "../recap";
import { ClockGrid } from "./ClockSection";
import { number } from "./format";
import { scopeOf } from "./scope";

export const ACCEPT = ".zip,.tgz,.tar.gz,.gz,.json,.html,application/zip,application/json,text/html";
const PEEK_PHASES = 5;

type IntakeProps = { example: StampedEntry[]; error: string; busy: string | null; onFile: (file: File) => void; onExample: () => void };

const Steps = () => (
  <div className="tt-steps">
    <h2>No file yet? Ask Google for it</h2>
    <ol>
      <li>Open <a href="https://takeout.google.com/" target="_blank" rel="noopener noreferrer">takeout.google.com</a> in the account you watch with.</li>
      <li>Click “Deselect all”, then tick only “YouTube and YouTube Music”.</li>
      <li>Create the export. Most people get the email the same day.</li>
      <li>Drop the .zip here. You do not have to unzip it.</li>
    </ol>
    <a className="tt-arrow" href="/guides/how-to-export-youtube-watch-history/">Every screen, step by step <ArrowRight size={18} aria-hidden="true" /></a>
  </div>
);

function MiniCalendar({ all }: { all: StampedEntry[] }) {
  const grid = useMemo(() => historyGrid(countByDay(all), yearsIn(all)), [all]);
  return (
    <div className="tt-mini-calendar">
      {grid.cells.map((cell) => <i key={cell.from} style={{ gridColumn: cell.column + 1, gridRow: cell.row + 1 }} data-shade={shadeOf(cell.count, grid.steps)} />)}
    </div>
  );
}

function MiniPhases({ all }: { all: StampedEntry[] }) {
  const { rows } = useMemo(() => readPhases(all, PEEK_PHASES), [all]);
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
function Peek({ example, onExample }: { example: StampedEntry[]; onExample: () => void }) {
  const whole = useMemo(() => scopeOf(example, yearsIn(example), null), [example]);
  return (
    <div className="tt-peek">
      <header>
        <h2>What comes out of the file</h2>
        <p><span className="sticker">Example, invented</span> {number(example.length)} videos nobody watched, run through the same code as yours.</p>
      </header>
      <figure><MiniCalendar all={example} /><figcaption>Every week of six years. You can open any of them.</figcaption></figure>
      <figure className="tt-night"><ClockGrid clock={whole.clock} /><figcaption>The hours you watch, weekday by weekday.</figcaption></figure>
      <figure><MiniPhases all={example} /><figcaption>The channels you fell for, and when it wore off.</figcaption></figure>
      <button type="button" className="btn" onClick={onExample}>Open the whole example <ArrowRight size={19} aria-hidden="true" /></button>
    </div>
  );
}

export function Intake({ example, error, busy, onFile, onExample }: IntakeProps) {
  return (
    <div className="tt-intake">
      <DropZone
        kind="takeout"
        title="Drop your Takeout file here"
        hint="The .zip as Google sent it, or the watch history inside: ZIP, TGZ, JSON or HTML."
        accept={ACCEPT}
        onFile={onFile}
        busy={busy}
      >
        <button type="button" className="btn btn-quiet" onClick={onExample}>See an example</button>
      </DropZone>
      <Steps />
      {error && <p className="tt-alert" role="alert">{error}</p>}
      <Peek example={example} onExample={onExample} />
    </div>
  );
}
