import type { Export } from "./export";

/** Made-up accounts, for whoever is still waiting for the export. */
const list = (names: string, year: number) => names.split(" ").map((name, i) => ({ name, since: Date.UTC(year, (i * 5) % 12, 3 + i * 2, 12) }));

const MUTUAL = "ana.paints rui_on_a_bike the.slow.cook marta.climbs oldtown.books jonas_e_lee paper.boats.studio nina.sews";

export const sampleExport: Export = {
  followers: [...list(MUTUAL, 2023), ...list("lucky.crypto.gains hikes.with.tom sofia.m.photo corner_bakery_22 green.balcony", 2025)],
  following: [...list(MUTUAL, 2022), ...list("big.travel.magazine that_famous_chef old.school.friend sneaker_drops_daily lena.in.berlin city.gym.official", 2024)],
  pending: list("private.ceramics quiet_neighbour", 2026),
};

export const sampleOlder: Export = { followers: [...sampleExport.followers!.slice(0, 11), ...list("old.school.friend lena.in.berlin", 2021)] };
