/**
 * Phases: stretches of months in which one channel was the most watched.
 *
 * The rule is this simple on purpose, because the page states it. A phase may
 * skip one month, so a fortnight away does not cut it in two. A month with fewer
 * than `MIN_MONTH_VIEWS` views of its top channel starts nothing.
 */
import { byChannel, monthIndex } from "./channels";
import type { StampedEntry } from "./recap";

const MIN_MONTH_VIEWS = 5;
const MIN_MONTHS = 2;
const ALLOWED_SKIP = 1;

export type Phase = {
  channel: string;
  /** Months counted from year 0, as `year * 12 + month`. */
  from: number;
  to: number;
  views: number;
  /** Views of every channel in the same months. */
  outOf: number;
};

export type PhaseRow = { channel: string; months: number[]; phases: Phase[]; total: number };

export type Phases = { firstMonth: number; months: number; rows: PhaseRow[] };

/** `months[channel][i]`, with i counted from the first month of the file. */
function monthlyViews(stamped: readonly StampedEntry[], firstMonth: number, length: number) {
  return byChannel(stamped).map(({ channel, views }) => {
    const months = new Array<number>(length).fill(0);
    for (const view of views) months[monthIndex(view) - firstMonth] += 1;
    return { channel, months, total: views.length };
  });
}

type Monthly = ReturnType<typeof monthlyViews>;

const leaderOf = (channels: Monthly, month: number) =>
  channels.reduce<Monthly[number] | null>(
    (best, item) => (item.months[month] >= MIN_MONTH_VIEWS && item.months[month] > (best?.months[month] ?? 0) ? item : best),
    null,
  );

function runsOf(leaders: readonly (string | null)[]): { channel: string; from: number; to: number }[] {
  const runs: { channel: string; from: number; to: number }[] = [];
  leaders.forEach((channel, month) => {
    if (!channel) return;
    const open = runs.findLast((run) => run.channel === channel);
    if (open && month - open.to <= ALLOWED_SKIP + 1) open.to = month;
    else runs.push({ channel, from: month, to: month });
  });
  return runs.filter(({ from, to }) => to - from + 1 >= MIN_MONTHS);
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** The `limit` channels with the biggest phases, in the order their phases began. */
export function readPhases(stamped: readonly StampedEntry[], limit: number): Phases {
  if (stamped.length === 0) return { firstMonth: 0, months: 0, rows: [] };
  const firstMonth = monthIndex(stamped[0]);
  const length = monthIndex(stamped[stamped.length - 1]) - firstMonth + 1;
  const all = new Array<number>(length).fill(0);
  for (const item of stamped) all[monthIndex(item) - firstMonth] += 1;

  const channels = monthlyViews(stamped, firstMonth, length);
  const leaders = all.map((_, month) => leaderOf(channels, month)?.channel ?? null);
  const phases = runsOf(leaders).map(({ channel, from, to }) => {
    const months = channels.find((item) => item.channel === channel)?.months ?? [];
    return {
      channel,
      from: firstMonth + from,
      to: firstMonth + to,
      views: sum(months.slice(from, to + 1)),
      outOf: sum(all.slice(from, to + 1)),
    };
  });

  const rows = channels
    .map((item) => ({ ...item, phases: phases.filter(({ channel }) => channel === item.channel) }))
    .filter((row) => row.phases.length > 0)
    .sort((a, b) => sum(b.phases.map(({ views }) => views)) - sum(a.phases.map(({ views }) => views)))
    .slice(0, limit)
    .sort((a, b) => a.phases[0].from - b.phases[0].from);
  return { firstMonth, months: length, rows };
}
