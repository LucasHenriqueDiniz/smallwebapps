const DEFAULT_BATCH = 5;
const MAX_BATCH = 1000;

/** How many IDs to list for what was typed: 5 when it is not a count, and at most 1,000. */
export function batchSize(typed: string): number {
  const count = Math.trunc(Number(typed.replaceAll(",", "")));
  return count >= 1 ? Math.min(count, MAX_BATCH) : DEFAULT_BATCH;
}
