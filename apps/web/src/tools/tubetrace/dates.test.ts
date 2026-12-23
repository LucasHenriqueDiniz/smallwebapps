import { describe, expect, it } from "vitest";
import { parseHtmlDate } from "@/tools/tubetrace/dates";

// Every expectation is a local clock reading, so the suite gives the same result
// under any TZ: `TZ=Asia/Kolkata pnpm --dir apps/web test --run`.
const local = (text: string) => {
  const date = parseHtmlDate(text);
  if (!date) return null;
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`;
};

const LABELS = [
  "GMT", "BST", "IST", "WET", "WEST", "CET", "CEST", "EET", "EEST", "MSK", "SAST", "PKT", "SGT", "HKT", "JST",
  "AWST", "ACST", "ACWST", "AEST", "AEDT", "NZST", "NZDT", "ChST", "EST", "EDT", "CST", "CDT", "MST", "MDT", "PST",
  "PDT", "AKST", "HST", "BRT", "BRST", "AMT", "ART", "UTC",
  "GMT-03:00", "GMT-3", "GMT+5:30", "GMT+05:30", "UTC+1", "UTC\u22123", "GMT+0530", "+03", "-0300",
];

describe("parseHtmlDate", () => {
  it.each(LABELS)("reads the clock as local time and drops the label %s", (label) => {
    expect(local(`Jul 5, 2026, 8:31:04 PM ${label}`)).toBe("2026-07-05 20:31:04");
    expect(local(`Jul 5, 2026, 8:31:04\u202fAM ${label}`)).toBe("2026-07-05 08:31:04");
    expect(local(`5 Jul 2026, 20:31:04 ${label}`)).toBe("2026-07-05 20:31:04");
    expect(local(`5 de jul. de 2026, 20:31:04 ${label}`)).toBe("2026-07-05 20:31:04");
  });

  it("reads a date with no label", () => {
    expect(local("Jan 5, 2026, 8:31:04 PM")).toBe("2026-01-05 20:31:04");
    expect(local("5 Jan 2026, 20:31:04")).toBe("2026-01-05 20:31:04");
    expect(local("5 de jan. de 2026, 20:31:04")).toBe("2026-01-05 20:31:04");
  });

  it("reads midnight and noon on a 12-hour clock", () => {
    expect(local("Jan 5, 2026, 12:05:00 AM EST")).toBe("2026-01-05 00:05:00");
    expect(local("Jan 5, 2026, 12:05:00 PM EST")).toBe("2026-01-05 12:05:00");
  });

  it("reads the lower-case and dotted halves of the day other English accounts get", () => {
    expect(local("5 Jan 2026, 8:31:04 pm IST")).toBe("2026-01-05 20:31:04");
    expect(local("Jan 5, 2026, 8:31:04 p.m. EST")).toBe("2026-01-05 20:31:04");
  });

  it.each([
    ["Jan", "jan.", 1], ["Feb", "fev.", 2], ["Mar", "março", 3], ["Apr", "abr.", 4],
    ["May", "mai.", 5], ["June", "jun.", 6], ["July", "jul.", 7], ["Aug", "ago.", 8],
    ["Sept", "set.", 9], ["Oct", "out.", 10], ["Nov", "nov.", 11], ["Dec", "dez.", 12],
  ])("reads %s and %s as month %i", (english, portuguese, month) => {
    const expected = `2026-${String(month).padStart(2, "0")}-05 20:31:04`;
    expect(local(`5 ${english} 2026, 20:31:04 GMT`)).toBe(expected);
    expect(local(`5 de ${portuguese} de 2026, 20:31:04 BRT`)).toBe(expected);
  });

  it.each([
    ["German", "05.01.2026, 20:31:04 MEZ"],
    ["German, month by name", "5. Jan. 2026, 20:31:04 MEZ"],
    ["European Portuguese, all in numbers", "05/01/2026, 20:31:04 WET"],
    ["French", "5 d\u00e9c. 2026, 20:31:04 CET"],
    ["Spanish", "5 dic 2026, 20:31:04 CET"],
    ["Colombian Spanish", "5 de dic de 2026, 8:31:04 p. m. COT"],
    ["Colombian Spanish, a month Portuguese shares", "5 de mar de 2026, 8:31:04 p. m. COT"],
    ["Albanian, a month English shares", "5 mar 2026, 8:31:04 m.d., CET"],
    ["Hindi", "5 \u091c\u0928\u0970 2026, 8:31:04 pm IST"],
    ["Japanese", "2026/01/05 20:31:04 JST"],
  ])("refuses a date it would have to guess at: %s", (_, text) => {
    expect(parseHtmlDate(text)).toBeNull();
  });

  it("refuses what is not a date", () => {
    for (const text of ["", "2026", "Watched in 2026", "31 Feb 2026, 20:31:04 GMT", "5 Jan 2026, 20:31:04 PM GMT", "5 Jan 2026, 24:61:04 GMT"]) {
      expect(parseHtmlDate(text)).toBeNull();
    }
  });
});
