/** Four years of a listener who does not exist. The artists, songs and podcasts are made up. */
import { buildHistory, type History } from "./history";
import { COUNTS_MS, type Play } from "./record";

const ARTISTS = ["Neon Turnip", "Mudflat Orchestra", "The Borrowed Ladders", "Ada Quillfeather", "Sock Drawer Choir", "Glass Gazebo", "The Unlikely Otters", "Marmalade Static", "Cardigan Weather", "Pocket Lighthouse", "Sunday Forklift", "Velvet Stapler"];
const FIRSTS = ["Paper", "Slow", "Orange", "Midnight", "Kitchen", "Borrowed", "Salt", "Window", "Crooked", "Little"];
const SECONDS = ["Summer", "Bicycle", "Weather", "Postcard", "Staircase", "Lantern", "Harbour", "Sweater"];
const SHOWS = ["The Imaginary Gardener", "Nine Minute Nonsense"];
/** Played a lot in the first year, then never again. */
const LEFT = "The Borrowed Ladders";
const PLAYS = 9_000;
const [FROM, TO] = [Date.UTC(2023, 0, 3), Date.UTC(2026, 11, 20)];

/** The same numbers every time, so the example is the same for everyone. */
function random(seed: number) {
  let state = seed;
  return () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
}

const song = (artist: number, n: number) => `${FIRSTS[(artist * 3 + n) % FIRSTS.length]} ${SECONDS[(artist + n * 5) % SECONDS.length]}`;

function playAt(end: number, next: () => number): Play {
  const base = { end, isExtended: true, isPrivate: next() < 0.02, isSkip: false };
  if (next() < 0.05) {
    const show = Math.floor(next() * SHOWS.length);
    return { ...base, ms: 600_000 + Math.floor(next() * 1_800_000), kind: "episode", title: `Episode ${1 + Math.floor(next() * 40)}`, by: SHOWS[show], album: "" };
  }
  // Squared, so a few artists take most of the time.
  let artist = Math.floor(next() ** 2 * ARTISTS.length);
  if (ARTISTS[artist] === LEFT && end > Date.UTC(2024, 0, 1)) artist = 0;
  const n = Math.floor(next() ** 2 * 9);
  const isSkip = next() < (n === 7 ? 0.5 : 0.04);
  const ms = isSkip ? Math.floor(next() * COUNTS_MS) : 120_000 + Math.floor(next() * 150_000);
  return { ...base, ms, isSkip, kind: "song", title: song(artist, n), by: ARTISTS[artist], album: `${SECONDS[(artist + Math.floor(n / 3)) % SECONDS.length]} Songs` };
}

export function samplePlays(): Play[] {
  const next = random(2023);
  const plays = Array.from({ length: PLAYS }, (_, i) => {
    const day = FROM + Math.floor((i / PLAYS) * (TO - FROM));
    const hour = [7, 8, 12, 17, 18, 19, 20, 21, 22, 23][Math.floor(next() * 10)];
    return playAt(day - (day % 86_400_000) + hour * 3_600_000 + Math.floor(next() * 3_600_000), next);
  });
  // One afternoon on repeat.
  const repeat = Date.UTC(2025, 5, 14, 15);
  for (let i = 0; i < 14; i++) plays.push({ end: repeat + i * 200_000, ms: 198_000, kind: "song", title: song(0, 0), by: ARTISTS[0], album: `${SECONDS[0]} Songs`, isPrivate: false, isSkip: false, isExtended: true });
  return plays.sort((a, b) => a.end - b.end);
}

export const sampleHistory = (): History => buildHistory(samplePlays());
