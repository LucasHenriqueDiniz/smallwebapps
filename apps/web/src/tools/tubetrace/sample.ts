/**
 * The example a visitor can open before having a file.
 *
 * The videos are real, by channels most people know, so the cards explain
 * themselves; see sample-videos.ts. The person is not: nobody watched this, and
 * the page marks every screen drawn from it as an example. The history comes
 * from a fixed seed, so the server and the browser draw the same thing, and it
 * is stamped in UTC so it looks the same in every time zone.
 */
import { UNKNOWN_CHANNEL, type WatchEntry } from "./history";
import { CHANNEL_PICTURES, PASSING, REGULARS, type SampleVideo } from "./sample-videos";

export const SAMPLE_TIME_ZONE = "UTC";

const SEED = 20210307;
const FIRST_DAY = Date.UTC(2021, 2, 7);
const LAST_DAY = Date.UTC(2026, 11, 19);
const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

type Period = {
  from: string;
  to: string;
  /** Chance of opening this channel on a day of the period. */
  chance: number;
  /** The most videos in one go. */
  most: number;
};

type Regular = {
  name: string;
  videos: SampleVideo[];
  hours: number[];
  weekendOnly?: boolean;
  music?: boolean;
  /** Above 0, the share of views that go to the first video of the list. */
  favourite?: number;
  periods: Period[];
};

const EVENING = [18, 19, 20, 20, 21, 21, 21, 22, 22, 23];
const COMMUTE = [7, 7, 8, 8, 12, 18];
const NIGHT_FEEDS = [1, 2, 2, 3, 3, 4, 5, 20];
const WORK_HOURS = [9, 10, 11, 14, 15, 16];

/** Someone who took up painting, then riddles, then had a baby, and never stopped working to the same music. */
const CHANNELS: Regular[] = [
  {
    ...REGULARS.bobRoss,
    hours: EVENING,
    periods: [
      { from: "2021-03", to: "2021-08", chance: 0.72, most: 4 },
      { from: "2021-09", to: "2021-11", chance: 0.18, most: 2 },
      { from: "2024-01", to: "2024-02", chance: 0.3, most: 2 },
      { from: "2025-12", to: "2026-02", chance: 0.35, most: 3 },
    ],
  },
  {
    ...REGULARS.kurzgesagt,
    hours: [20, 21, 22, 22, 23, 23, 0, 0],
    periods: [
      { from: "2021-10", to: "2022-07", chance: 0.66, most: 7 },
      { from: "2022-08", to: "2022-10", chance: 0.2, most: 3 },
      { from: "2024-11", to: "2025-01", chance: 0.22, most: 3 },
    ],
  },
  {
    ...REGULARS.tedEd,
    hours: COMMUTE,
    periods: [
      { from: "2022-08", to: "2023-05", chance: 0.74, most: 3 },
      { from: "2023-06", to: "2023-07", chance: 0.2, most: 1 },
    ],
  },
  {
    ...REGULARS.markRober,
    hours: [12, 13, 19, 20, 21, 21, 22],
    periods: [
      { from: "2023-04", to: "2023-12", chance: 0.6, most: 5 },
      { from: "2024-07", to: "2024-07", chance: 0.2, most: 2 },
      { from: "2026-04", to: "2026-08", chance: 0.55, most: 5 },
    ],
  },
  {
    ...REGULARS.pinkfong,
    hours: NIGHT_FEEDS,
    favourite: 0.55,
    periods: [
      { from: "2024-02", to: "2024-10", chance: 0.82, most: 3 },
      { from: "2024-11", to: "2025-01", chance: 0.4, most: 1 },
    ],
  },
  {
    ...REGULARS.superSimpleSongs,
    hours: NIGHT_FEEDS,
    periods: [{ from: "2024-04", to: "2024-12", chance: 0.2, most: 2 }],
  },
  {
    ...REGULARS.primitiveTechnology,
    hours: [13, 20, 21, 21, 22, 22, 23],
    periods: [{ from: "2025-02", to: "2025-11", chance: 0.64, most: 6 }],
  },
  {
    ...REGULARS.lofiGirl,
    hours: WORK_HOURS,
    music: true,
    periods: [{ from: "2021-03", to: "2026-12", chance: 0.34, most: 3 }],
  },
  {
    ...REGULARS.dudePerfect,
    hours: [21, 22, 22, 23, 23],
    periods: [
      { from: "2021-10", to: "2022-04", chance: 0.3, most: 2 },
      { from: "2022-10", to: "2023-04", chance: 0.34, most: 2 },
      { from: "2023-10", to: "2024-01", chance: 0.3, most: 2 },
      { from: "2025-10", to: "2026-04", chance: 0.36, most: 3 },
      { from: "2026-10", to: "2026-12", chance: 0.4, most: 3 },
    ],
  },
  {
    ...REGULARS.mrBean,
    hours: [14, 16, 20, 21, 22, 23, 0, 1],
    weekendOnly: true,
    periods: [
      { from: "2021-06", to: "2023-12", chance: 0.36, most: 9 },
      { from: "2025-06", to: "2026-12", chance: 0.4, most: 11 },
    ],
  },
  {
    ...REGULARS.rickAstley,
    hours: EVENING,
    periods: [
      { from: "2021-03", to: "2025-12", chance: 0.03, most: 1 },
      { from: "2026-01", to: "2026-12", chance: 0.09, most: 1 },
    ],
  },
];

/** How many passing channels the person knows on the first day; the rest turn up along the years. */
const KNOWN_AT_FIRST = 24;

/** Days with nothing at all: two weeks every August, and one long stop. */
const SILENCES = [
  ["2021-08-07", "2021-08-20"],
  ["2022-08-13", "2022-08-26"],
  ["2023-01-28", "2023-03-02"],
  ["2024-08-10", "2024-08-22"],
  ["2025-08-02", "2025-08-17"],
  ["2026-08-15", "2026-08-27"],
].map(([from, to]) => [Date.parse(from), Date.parse(to)]);

/** mulberry32: small, seeded, the same everywhere. */
function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

type Random = () => number;
const pick = <T,>(items: readonly T[], random: Random) => items[Math.floor(random() * items.length)];

const linkFor = (id: string, music = false) => `https://${music ? "music" : "www"}.youtube.com/watch?v=${id}`;
const isOut = (published: string, day: number) => Date.parse(published) < day;

const startOf = (day: number, hours: readonly number[], random: Random) =>
  day + pick(hours, random) * 60 * MINUTE_MS + Math.floor(random() * 60) * MINUTE_MS;

function sittingWith(channel: Regular, most: number, day: number, random: Random): WatchEntry[] {
  const videos = channel.videos.filter(([, published]) => isOut(published, day));
  const length = 1 + Math.floor(random() ** 2 * most);
  const first = Math.floor(random() * videos.length);
  let time = startOf(day, channel.hours, random);
  return Array.from({ length }, (_, index) => {
    const repeats = channel.favourite !== undefined && random() < channel.favourite;
    const [id, , title] = videos[repeats ? 0 : (first + index) % videos.length];
    const entry = { title, channel: channel.name, url: linkFor(id, channel.music), time: new Date(time) };
    time += (4 + Math.floor(random() * 19)) * MINUTE_MS;
    return entry;
  });
}

function passingView(day: number, random: Random): WatchEntry {
  const age = (day - FIRST_DAY) / (LAST_DAY - FIRST_DAY);
  const known = KNOWN_AT_FIRST + Math.floor((PASSING.length - KNOWN_AT_FIRST) * age ** 2);
  const [channel, id, , title] = pick(PASSING.slice(0, known).filter(([, , published]) => isOut(published, day)), random);
  const time = new Date(startOf(day, [...EVENING, 12, 13, 17], random));
  // A few videos keep their link and lose their channel, as in a real export.
  return { title, channel: random() < 0.06 ? UNKNOWN_CHANNEL : channel, url: linkFor(id), time };
}

function viewsOf(day: number, random: Random): WatchEntry[] {
  const date = new Date(day);
  const month = date.toISOString().slice(0, 7);
  const weekend = date.getUTCDay() % 6 === 0;
  const planned = CHANNELS.flatMap((channel) => {
    const period = channel.periods.find(({ from, to }) => month >= from && month <= to);
    if (!period || (channel.weekendOnly && !weekend)) return [];
    return random() < period.chance ? sittingWith(channel, period.most, day, random) : [];
  });
  const passing = Array.from({ length: Math.floor(random() ** 3 * (weekend ? 5 : 3)) }, () => passingView(day, random));
  return [...planned, ...passing];
}

/** Large enough for the biggest face of a poster. */
const PICTURE_SIZE = 240;

/** Where YouTube serves the picture a channel of the example gave itself. */
export function samplePicture(channel: string, size = PICTURE_SIZE): string | null {
  const path = CHANNEL_PICTURES[channel];
  return path ? `https://yt3.googleusercontent.com/${path}=s${size}-c-k-c0x00ffffff-no-rj` : null;
}

export function sampleHistory(): WatchEntry[] {
  const random = randomFrom(SEED);
  const entries: WatchEntry[] = [];
  for (let day = FIRST_DAY; day <= LAST_DAY; day += DAY_MS) {
    const views = viewsOf(day, random);
    if (!SILENCES.some(([from, to]) => day >= from && day <= to)) entries.push(...views);
  }
  return entries.sort((a, b) => a.time.getTime() - b.time.getTime());
}
