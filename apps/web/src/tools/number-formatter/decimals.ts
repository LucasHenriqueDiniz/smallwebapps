export const MAX_DECIMALS = 20;

/** What was typed in a decimals field, within the range the field announces. */
export function toDecimals(typed: string): number {
  return Math.min(MAX_DECIMALS, Math.max(0, Math.trunc(Number(typed)) || 0));
}
