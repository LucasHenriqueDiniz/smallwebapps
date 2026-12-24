import type { Account, Export } from "./export";

export type View = "one-way" | "fans" | "mutual" | "pending" | "left" | "joined";
export type Views = Partial<Record<View, Account[]>>;

const without = (accounts: readonly Account[], others: readonly Account[]) => {
  const names = new Set(others.map(({ name }) => name));
  return accounts.filter(({ name }) => !names.has(name));
};

/** `older` is an export from before, if there is one. */
export function compare(now: Export, older: Export | null): Views {
  const [followers, following] = [now.followers ?? [], now.following ?? []];
  const oneWay = without(following, followers);
  return {
    "one-way": oneWay,
    fans: without(followers, following),
    mutual: without(following, oneWay),
    ...(now.pending?.length ? { pending: now.pending } : {}),
    ...(older?.followers ? { left: without(older.followers, followers), joined: without(followers, older.followers) } : {}),
  };
}

const YEAR = 366 * 86_400_000;

/**
 * Instagram offers the last year first, and a list cut to that year shows
 * everybody who followed before it as a stranger. When no follow in the file is
 * older than a year, that is likely what happened.
 */
export function looksCut({ followers = [], following = [] }: Export, now = Date.now()): boolean {
  const dates = [...followers, ...following].flatMap(({ since }) => since ?? []);
  return dates.length > 0 && dates.every((date) => date > now - YEAR);
}

export type Order = "new" | "old" | "name";

export function arranged(accounts: readonly Account[], search: string, order: Order): Account[] {
  const wanted = search.trim().toLowerCase().replace(/^@/, "");
  const found = accounts.filter(({ name }) => name.includes(wanted));
  if (order === "name") return found.sort((a, b) => a.name.localeCompare(b.name));
  const sign = order === "new" ? -1 : 1;
  // Accounts without a date go last either way.
  return found.sort((a, b) => (a.since === null ? 1 : b.since === null ? -1 : sign * (a.since - b.since)));
}
