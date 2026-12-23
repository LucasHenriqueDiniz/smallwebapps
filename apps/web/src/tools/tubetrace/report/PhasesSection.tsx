/** What you were into, month by month: one row per channel that once led. */
import { useMemo } from "react";
import { readPhases, type PhaseRow, type Phases } from "../phases";
import type { StampedEntry } from "../recap";
import { count, month, monthSpan, number, percent } from "./format";
import { Face } from "./art/pictures";
import { Section, TableView, TipLayer } from "./parts";

const ROWS = 9;

const inPhase = (row: PhaseRow, value: number) => row.phases.some(({ from, to }) => value >= from && value <= to);

function Wave({ row, firstMonth, max }: { row: PhaseRow; firstMonth: number; max: number }) {
  return (
    <div className="tt-wave" aria-hidden="true">
      {row.months.map((value, i) => (
        <span key={i} data-tip={`${month(firstMonth + i)}: ${count(value, "video")} from ${row.channel}`}>
          <i style={{ height: `${(value / max) * 100}%` }} data-on={inPhase(row, firstMonth + i) || undefined} />
        </span>
      ))}
    </div>
  );
}

export function PhaseChart({ phases }: { phases: Phases }) {
  const { rows, firstMonth, months } = phases;
  const max = Math.max(...rows.flatMap((row) => row.months));
  const januaries = Array.from({ length: months }, (_, i) => firstMonth + i).filter((value) => value % 12 === 0);
  return (
    <TipLayer className="tt-phases">
      {rows.map((row) => (
        <div key={row.channel} className="tt-phase">
          <div className="tt-phase-name">
            <Face channel={row.channel} />
            <div>
              <strong>{row.channel}</strong>
              {row.phases.map(({ from, to, views, outOf }) => (
                <span key={from}>{monthSpan(from, to)}: {number(views)} videos, {percent(views, outOf)} of your videos</span>
              ))}
            </div>
          </div>
          <Wave row={row} firstMonth={firstMonth} max={max} />
        </div>
      ))}
      <div className="tt-phase-axis" aria-hidden="true">
        {januaries.map((value) => <span key={value} style={{ left: `${((value - firstMonth) / months) * 100}%` }}>{value / 12}</span>)}
      </div>
    </TipLayer>
  );
}

export function PhasesSection({ all }: { all: StampedEntry[] }) {
  const phases = useMemo(() => readPhases(all, ROWS), [all]);
  return (
    <Section
      id="phases"
      title="Your phases"
      intro="A phase is two months or more in which one channel was the one you opened most. One month off does not end it. In red, the months it led; in grey, the rest of its life in your history. Always the whole file."
    >
      {phases.rows.length === 0 ? (
        <p className="tt-none">No channel led for two months in this file, so there is no phase to draw.</p>
      ) : (
        <>
          <PhaseChart phases={phases} />
          <TableView
            head={["Channel", "Phase", "Videos", "Share of all"]}
            rows={phases.rows.flatMap((row) => row.phases.map(({ from, to, views, outOf }) => [row.channel, monthSpan(from, to), views, percent(views, outOf)]))}
          />
        </>
      )}
    </Section>
  );
}
