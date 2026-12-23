/**
 * Reading the date line of an entry in Takeout's watch-history.html.
 *
 * Google writes it in the account's language, with a zone label at the end:
 * "Jan 5, 2026, 8:31:04 PM EST", "5 Jul 2026, 20:31:04 BST",
 * "5 de jan. de 2026, 20:31:04 BRT". The clock is read as the browser's local
 * time and the label is dropped, a numeric one like GMT-03:00 included. BST, IST
 * and CST each name more than one zone, so labels cannot be converted reliably,
 * and two files from the same zone must not differ because one label is a number.
 *
 * The text never goes to `new Date(text)`: it refuses most labels, and with the
 * label removed it reads the German 05.01.2026 as 1 May. A date no pattern here
 * knows is null, so the caller can say how many entries it left out.
 *
 * Which dates are read is stated on the tool page and in the guides
 * `youtube-takeout-json-vs-html` and `youtube-watch-history-json-format`;
 * change them together.
 */

/** English and Portuguese, by the first three letters: "Sept", "março". */
const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  fev: 1,
  mar: 2,
  apr: 3,
  abr: 3,
  may: 4,
  mai: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  ago: 7,
  sep: 8,
  set: 8,
  oct: 9,
  out: 9,
  nov: 10,
  dec: 11,
  dez: 11,
};

const MONTH_FIRST = /^(?<month>\p{L}{3,})\.? (?<day>\d{1,2}),? (?<year>\d{4}),? (?<clock>.+)$/u;
const DAY_FIRST = /^(?<day>\d{1,2}) (?:de )?(?<month>\p{L}{3,})\.? (?:de )?(?<year>\d{4}),? (?<clock>.+)$/u;

// Whatever follows the time has to be AM/PM or a zone label. Another language's
// "p. m." or "m.d." is neither, and skipping it would put the view 12 hours off.
const CLOCK =
  /^(?<hour>[01]?\d|2[0-3]):(?<minute>[0-5]\d)(?::(?<second>[0-5]\d))?(?: ?(?<half>[AaPp])\.?[Mm]\.?)?(?: (?:[A-Z][A-Za-z]{1,4}|(?:GMT|UTC)?[+\-\u2212]\d{1,2}(?::?\d{2})?))?$/;

/** The hour on a 24-hour clock, or null for one that no 12-hour clock shows. */
function hourOf(hour: number, half: string | undefined): number | null {
  if (!half) return hour;
  if (hour > 12) return null;
  return (hour % 12) + (half.toLowerCase() === "p" ? 12 : 0);
}

export function parseHtmlDate(text: string): Date | null {
  // `\s` covers the narrow no-break space Google puts before AM and PM.
  const line = text.replace(/\s+/g, " ").trim();
  const date = (line.match(MONTH_FIRST) ?? line.match(DAY_FIRST))?.groups;
  const clock = date?.clock.match(CLOCK)?.groups;
  if (!date || !clock) return null;

  const month = MONTHS[date.month.slice(0, 3).toLowerCase()];
  const hour = hourOf(Number(clock.hour), clock.half);
  if (month === undefined || hour === null) return null;

  const day = Number(date.day);
  const time = new Date(Number(date.year), month, day, hour, Number(clock.minute), Number(clock.second ?? 0));
  return time.getDate() === day ? time : null;
}
