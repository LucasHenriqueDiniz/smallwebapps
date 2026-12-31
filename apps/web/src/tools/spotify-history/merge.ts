/**
 * The same play can arrive twice: in an old download and a new one, or in both
 * exports. It is counted once.
 */
import type { Play } from "./record";

/** The short export writes the time to the minute. */
const SAME_PLAY_MS = 60_000;

const exactKey = (play: Play) => `${play.end}\n${play.ms}\n${play.by}\n${play.title}`;

/**
 * Files of one export. A line that one file holds twice stays twice; the same
 * line in two files is the same play.
 */
function overlaid(files: readonly Play[][]): Play[] {
  const kept = new Map<string, number>();
  const plays: Play[] = [];
  for (const file of files) {
    const here = new Map<string, number>();
    for (const play of file) {
      const key = exactKey(play);
      const times = (here.get(key) ?? 0) + 1;
      here.set(key, times);
      if (times <= (kept.get(key) ?? 0)) continue;
      kept.set(key, times);
      plays.push(play);
    }
  }
  return plays;
}

const sameContent = (play: Play) => `${play.by}\n${play.title}${play.title ? "" : play.ms}`;
/** The long export names the artist of the album, which on a compilation is not who the short one names. */
const sameLength = (play: Play) => `${play.title}\n${play.ms}`;

/**
 * Pairs each short play with a long one of the same key that ended within a
 * minute of it, one for one, and returns what found no pair on either side.
 */
function unpaired(long: readonly Play[], short: readonly Play[], keyOf: (play: Play) => string) {
  const lists = new Map<string, Play[]>();
  for (const play of long) {
    const key = keyOf(play);
    const list = lists.get(key);
    if (list) list.push(play);
    else lists.set(key, [play]);
  }
  for (const list of lists.values()) list.sort((a, b) => a.end - b.end);
  /** How many of each list are behind: taken, or too old for what comes next. */
  const at = new Map<string, number>();
  const taken = new Set<Play>();
  const alone = [...short].sort((a, b) => a.end - b.end).filter((play) => {
    const key = keyOf(play);
    const list = lists.get(key);
    if (!list) return true;
    let i = at.get(key) ?? 0;
    while (i < list.length && list[i].end < play.end - SAME_PLAY_MS) i++;
    const isTaken = i < list.length && list[i].end <= play.end + SAME_PLAY_MS;
    if (isTaken) taken.add(list[i]);
    at.set(key, isTaken ? i + 1 : i);
    return !isTaken;
  });
  return { long: long.filter((play) => !taken.has(play)), short: alone };
}

/** The plays of the short export that the long one does not already hold. */
function missingFrom(long: readonly Play[], short: readonly Play[]): Play[] {
  const byName = unpaired(long, short, sameContent);
  return unpaired(byName.long, byName.short, sameLength).short;
}

/** Every play once, oldest first. Each inner list is one file. */
export function mergePlays(files: readonly Play[][]): Play[] {
  const long = overlaid(files.filter((file) => file[0]?.isExtended));
  const short = overlaid(files.filter((file) => file[0] && !file[0].isExtended));
  return long.concat(missingFrom(long, short)).sort((a, b) => a.end - b.end);
}
