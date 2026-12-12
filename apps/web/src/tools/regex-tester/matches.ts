export type RegexMatch = { match: string; index: number; groups: string[] };

/**
 * Every match with the `g` flag, the first one without it. `matchAll` steps past
 * empty matches; an `exec` loop has to do it by hand or `a*` never ends.
 */
export function findMatches(pattern: string, flags: string, text: string): RegexMatch[] {
  const regex = new RegExp(pattern, flags);
  const first = regex.global ? null : regex.exec(text);
  const found = regex.global ? Array.from(text.matchAll(regex)) : first ? [first] : [];
  return found.map((match) => ({ match: match[0], index: match.index, groups: match.slice(1) }));
}
