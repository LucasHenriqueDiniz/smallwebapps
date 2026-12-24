/** Any two years of the file side by side. */
import { useMemo, useState } from "react";
import { dateOfDay } from "../calendar";
import { MONTH_NAMES, WEEKDAY_NAMES, type StampedEntry } from "../recap";
import { readYears, type YearRow } from "../years";
import { count, day, hour, number } from "./format";
import { Section, TipLayer } from "./parts";

const change = (now: number, before: number) => {
  const difference = now - before;
  return difference === 0 ? "same" : `${difference > 0 ? "+" : "−"}${number(Math.abs(difference))}`;
};
const share = (value: number) => `${Math.round(value * 100)}%`;

type Line = { label: string; of: (row: YearRow) => string; compare?: (row: YearRow) => number };
const LINES: Line[] = [
  { label: "Videos opened", of: ({ views }) => number(views), compare: ({ views }) => views },
  { label: "Different videos", of: ({ videos }) => number(videos), compare: ({ videos }) => videos },
  { label: "Days with a video", of: ({ daysWithViews }) => number(daysWithViews), compare: ({ daysWithViews }) => daysWithViews },
  { label: "Channels", of: ({ channels }) => number(channels), compare: ({ channels }) => channels },
  { label: "Channels never opened before", of: ({ newChannels }) => number(newChannels), compare: ({ newChannels }) => newChannels },
  { label: "Top channel", of: ({ topChannel }) => topChannel ?? "none named" },
  { label: "Peak hour", of: ({ peakHour }) => hour(peakHour) },
  { label: "Busiest weekday", of: ({ peakWeekday }) => WEEKDAY_NAMES[peakWeekday] },
  { label: "Between midnight and 5 am", of: ({ nightShare }) => share(nightShare) },
];

/** The first and last years rarely run from January to December, which skews every total. */
function partialNote(all: StampedEntry[], picked: YearRow[]): string | null {
  const [first, last] = [all[0].local, all[all.length - 1].local];
  const notes = [
    picked.some(({ year }) => year === first.year) && dateOfDay(first.day).getUTCMonth() > 0 && `The file starts on ${day(first.day)}`,
    picked.some(({ year }) => year === last.year) && dateOfDay(last.day).getUTCMonth() < 11 && `The file ends on ${day(last.day)}`,
  ].filter(Boolean);
  return notes.length > 0 ? `${notes.join(". ")}, so that year is not a full one.` : null;
}

function MonthColumns({ rows }: { rows: YearRow[] }) {
  const max = Math.max(...rows.flatMap(({ months }) => months));
  return (
    <TipLayer className="tt-columns">
      {MONTH_NAMES.map((name, month) => (
        <div key={name}>
          <div className="tt-columns-pair">
            {rows.map((row, i) => (
              <span key={i} data-tip={`${name} ${row.year}: ${count(row.months[month], "video")}`}>
                <i data-side={i} style={{ height: `${(row.months[month] / max) * 100}%` }} />
              </span>
            ))}
          </div>
          <span>{name.slice(0, 3)}</span>
        </div>
      ))}
    </TipLayer>
  );
}

export function YearsSection({ all }: { all: StampedEntry[] }) {
  const years = useMemo(() => readYears(all), [all]);
  const [picks, setPicks] = useState<[number, number]>([0, 1]);
  const intro = "Two years next to each other. Always the whole file, whatever year is picked at the top.";
  if (years.length < 2) {
    return (
      <Section id="years" title="Year against year" intro={intro}>
        <p className="tt-none">This file covers {years[0].year} only, so there is no other year to hold it against.</p>
      </Section>
    );
  }
  const rows = picks.map((index) => years[index] ?? years[0]);
  const note = partialNote(all, rows);
  const choose = (side: number, index: number) => setPicks((now) => (side === 0 ? [index, now[1]] : [now[0], index]));

  return (
    <Section id="years" title="Year against year" intro={intro}>
      <div className="tt-versus">
        {rows.map((row, side) => (
          <label key={side}>
            <i data-side={side} aria-hidden="true" />
            <span className="sr-only">{side === 0 ? "First year" : "Second year"}</span>
            <select value={years.indexOf(row)} onChange={(event) => choose(side, Number(event.target.value))}>
              {years.map(({ year }, i) => <option key={year} value={i}>{year}</option>)}
            </select>
          </label>
        ))}
      </div>
      <MonthColumns rows={rows} />
      <div className="tt-table-scroll">
        <table className="tt-years">
          <thead><tr><td />{rows.map(({ year }, i) => <th key={i} scope="col">{year}</th>)}<th scope="col">Change</th></tr></thead>
          <tbody>
            {LINES.map(({ label, of, compare }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {rows.map((row, i) => <td key={i}>{of(row)}</td>)}
                <td>{compare ? change(compare(rows[0]), compare(rows[1])) : of(rows[0]) === of(rows[1]) ? "same" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note && <p className="tt-small">{note}</p>}
    </Section>
  );
}
