export const MAX_DECIMALS = 20;

/** What was typed in a decimals field, within the range the field announces. */
export function toDecimals(typed: string): number {
  return Math.min(MAX_DECIMALS, Math.max(0, Math.trunc(Number(typed)) || 0));
}

/** The number with an exponent that is a multiple of three: 1.23 × 10^6. */
export function toEngineering(value: number, decimals: number): string {
  const exponent = Math.floor(Number(value.toExponential().split("e")[1]) / 3) * 3;
  return `${(value / 10 ** exponent).toFixed(decimals)} × 10^${exponent}`;
}
