/**
 * The example a visitor can open before having a file: an invented history.
 *
 * Nobody watched this. The channels, the titles and the dates are made up, and
 * the page marks every screen drawn from it as an example. It is generated from
 * a fixed seed, so the server and the browser draw the same thing, and it is
 * stamped in UTC so it looks the same in every time zone.
 */
import { UNKNOWN_CHANNEL, type WatchEntry } from "./history";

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

type SampleChannel = {
  name: string;
  hours: number[];
  weekendOnly?: boolean;
  music?: boolean;
  /** Above 0, the share of views that go to the first title of the list. */
  favourite?: number;
  periods: Period[];
  titles: string[];
};

const EVENING = [18, 19, 20, 20, 21, 21, 21, 22, 22, 23];
const COMMUTE = [7, 7, 8, 8, 12, 18];
const NIGHT_FEEDS = [1, 2, 2, 3, 3, 4, 5, 20];
const WORK_HOURS = [9, 10, 11, 14, 15, 16];

const CHANNELS: SampleChannel[] = [
  {
    name: "Slow Crust Sunday",
    hours: EVENING,
    periods: [
      { from: "2021-03", to: "2021-08", chance: 0.72, most: 4 },
      { from: "2021-09", to: "2021-11", chance: 0.18, most: 2 },
      { from: "2024-01", to: "2024-02", chance: 0.3, most: 2 },
      { from: "2025-12", to: "2026-02", chance: 0.35, most: 3 },
    ],
    titles: [
      "My starter died, so we begin again",
      "Rye loaf, no mixer",
      "What an underproofed crumb looks like",
      "Baking in a borrowed oven",
      "Focaccia for people who cannot wait",
      "Shaping a boule, slowly",
      "Seven flours, one recipe",
      "Why I stopped weighing water",
    ],
  },
  {
    name: "Rook and Rye",
    hours: [20, 21, 22, 22, 23, 23, 0, 0],
    periods: [
      { from: "2021-10", to: "2022-07", chance: 0.66, most: 7 },
      { from: "2022-08", to: "2022-10", chance: 0.2, most: 3 },
      { from: "2024-11", to: "2025-01", chance: 0.22, most: 3 },
    ],
    titles: [
      "The quiet move nobody plays",
      "Losing on time, a study",
      "Endgames with one extra pawn",
      "I played the same opening 100 times",
      "Club night, board four",
      "A draw that felt like a win",
      "Blitz until I drop a queen",
      "Reading an old scoresheet",
    ],
  },
  {
    name: "Nine Minute Norwegian",
    hours: COMMUTE,
    periods: [
      { from: "2022-08", to: "2023-05", chance: 0.74, most: 3 },
      { from: "2023-06", to: "2023-07", chance: 0.2, most: 1 },
    ],
    titles: [
      "Lesson 12: ordering coffee",
      "Lesson 18: the weather, again",
      "Lesson 23: my brother's boat",
      "Lesson 31: numbers over a hundred",
      "Lesson 37: excuses for being late",
      "Lesson 44: at the dentist",
      "Lesson 52: a phone call",
    ],
  },
  {
    name: "Two Wheels, One Tent",
    hours: [12, 13, 19, 20, 21, 21, 22],
    periods: [
      { from: "2023-04", to: "2023-12", chance: 0.6, most: 5 },
      { from: "2024-07", to: "2024-07", chance: 0.2, most: 2 },
      { from: "2026-04", to: "2026-08", chance: 0.55, most: 5 },
    ],
    titles: [
      "Day 1: too much luggage",
      "Day 9: rain, then more rain",
      "Day 16: the wrong side of the valley",
      "Everything I sent home",
      "Fixing a spoke with string",
      "A night behind the petrol station",
      "What I ate for 30 days",
      "Day 41: the sea",
    ],
  },
  {
    name: "Rain for Small People",
    hours: NIGHT_FEEDS,
    favourite: 0.55,
    periods: [
      { from: "2024-02", to: "2024-10", chance: 0.82, most: 3 },
      { from: "2024-11", to: "2025-01", chance: 0.4, most: 1 },
    ],
    titles: ["Rain on a tent, 10 hours", "Washing machine, 8 hours", "Hair dryer in the next room", "Slow fan, dark screen"],
  },
  {
    name: "The Long Splice",
    hours: [13, 20, 21, 21, 22, 22, 23],
    periods: [{ from: "2025-02", to: "2025-11", chance: 0.64, most: 6 }],
    titles: [
      "Buying a boat that does not float",
      "Taking out the old engine",
      "Rot, and where it hides",
      "Planking, week 3",
      "I made the wrong cut",
      "Varnish needs patience",
      "First time back in the water",
      "Steam bending in the kitchen",
    ],
  },
  {
    name: "Late Lamp Radio",
    hours: WORK_HOURS,
    music: true,
    periods: [{ from: "2021-03", to: "2026-12", chance: 0.34, most: 3 }],
    titles: ["Desk hours, side A", "Desk hours, side B", "Slow piano for spreadsheets", "Tape loops, no words", "Morning set", "Quiet drums", "Two hours of vibraphone", "Rhodes in the next room", "Low volume jazz", "Strings, no words"],
  },
  {
    name: "Overtime Bench",
    hours: [21, 22, 22, 23, 23],
    periods: [
      { from: "2021-10", to: "2022-04", chance: 0.3, most: 2 },
      { from: "2022-10", to: "2023-04", chance: 0.34, most: 2 },
      { from: "2023-10", to: "2024-01", chance: 0.3, most: 2 },
      { from: "2025-10", to: "2026-04", chance: 0.36, most: 3 },
      { from: "2026-10", to: "2026-12", chance: 0.4, most: 3 },
    ],
    titles: ["Last night in ten minutes", "The bench unit nobody guards", "One play, four angles", "Trade talk", "Road trip notes"],
  },
  {
    name: "Paula Plays Everything",
    hours: [14, 16, 20, 21, 22, 23, 0, 1],
    weekendOnly: true,
    periods: [
      { from: "2021-06", to: "2023-12", chance: 0.36, most: 9 },
      { from: "2025-06", to: "2026-12", chance: 0.4, most: 11 },
    ],
    titles: [
      "Island farm, part 1",
      "Island farm, part 2",
      "Island farm, part 3",
      "I finally read the manual",
      "The train game",
      "Boss, attempt 40",
      "A cosy one for Sunday",
      "Building a bridge badly",
    ],
  },
];

const PASSING_FIRST = ["Copper", "Paper", "Second", "Harbour", "Tiny", "Plain", "Northern", "Borrowed", "Folding", "Left", "Salt", "Spare"];
const PASSING_LAST = ["Ladder", "Workshop", "Almanac", "Kitchen", "Signal", "Garden", "Atlas", "Garage", "Notebook", "Balcony", "Theory", "Minutes"];
/** Picked by the date, so most passing channels turn up once, as they do in a real history. */
const PASSING_ENDINGS = ["", " TV", " Daily", " Lab", " Club", " Films", " Archive", " Live", " Weekly", " Studio", " Explained", " at Home", " Abroad", " for Two", " Diaries", " Unboxed", " Collective", " & Sons", " Radio"];
const PASSING_TITLES = [
  "How to fix a dripping tap",
  "The bridge that hums",
  "Tidying one drawer",
  "Why maps lie",
  "Knots for beginners",
  "A history of the zip",
  "Moving a piano upstairs",
  "The last lighthouse keeper",
  "Repotting without panic",
  "What is inside a battery",
];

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

const linkFor = (channel: string, title: string, music = false) => {
  const id = [...`${channel}/${title}`].reduce((hash, letter) => (Math.imul(hash, 31) + letter.charCodeAt(0)) >>> 0, 7);
  return `https://${music ? "music" : "www"}.youtube.com/watch?v=example${id.toString(36)}`;
};

const startOf = (day: number, hours: readonly number[], random: Random) =>
  day + pick(hours, random) * 60 * MINUTE_MS + Math.floor(random() * 60) * MINUTE_MS;

function sittingWith(channel: SampleChannel, most: number, day: number, random: Random): WatchEntry[] {
  const length = 1 + Math.floor(random() ** 2 * most);
  const first = Math.floor(random() * channel.titles.length);
  let time = startOf(day, channel.hours, random);
  return Array.from({ length }, (_, index) => {
    const repeats = channel.favourite !== undefined && random() < channel.favourite;
    const title = channel.titles[repeats ? 0 : (first + index) % channel.titles.length];
    const entry = { title, channel: channel.name, url: linkFor(channel.name, title, channel.music), time: new Date(time) };
    time += (4 + Math.floor(random() * 19)) * MINUTE_MS;
    return entry;
  });
}

function passingView(day: number, random: Random): WatchEntry {
  const ending = PASSING_ENDINGS[(day / DAY_MS) % PASSING_ENDINGS.length];
  const channel = `${pick(PASSING_FIRST, random)} ${pick(PASSING_LAST, random)}${ending}`;
  const title = pick(PASSING_TITLES, random);
  const time = new Date(startOf(day, [...EVENING, 12, 13, 17], random));
  // A few videos keep their link and lose their channel, as in a real export.
  return { title, channel: random() < 0.06 ? UNKNOWN_CHANNEL : channel, url: linkFor(channel, title), time };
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

export function sampleHistory(): WatchEntry[] {
  const random = randomFrom(SEED);
  const entries: WatchEntry[] = [];
  for (let day = FIRST_DAY; day <= LAST_DAY; day += DAY_MS) {
    const views = viewsOf(day, random);
    if (!SILENCES.some(([from, to]) => day >= from && day <= to)) entries.push(...views);
  }
  return entries.sort((a, b) => a.time.getTime() - b.time.getTime());
}
