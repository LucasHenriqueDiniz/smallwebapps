import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  addMonths,
  calendarDiff,
  daysBetween,
  nowInputValue,
  parseCalendarDate,
  todayInputValue,
} from "@/lib/calendar";

// The bug this module replaces only shows west of Greenwich, so the suite runs
// there whatever zone the machine is in.
const machineZone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "America/Sao_Paulo";
});
afterAll(() => {
  if (machineZone === undefined) delete process.env.TZ;
  else process.env.TZ = machineZone;
});

const date = (value: string) => parseCalendarDate(value)!;
const diff = (from: string, to: string) => calendarDiff(date(from), date(to));

describe("parseCalendarDate", () => {
  it("keeps the day that was typed", () => {
    expect(new Date("1990-06-15").getDate()).toBe(14); // the zone above is in effect
    expect(date("1990-06-15").getUTCDate()).toBe(15);
    expect(date("1990-06-15").getUTCMonth()).toBe(5);
  });

  it("returns null for text that is not a date", () => {
    expect(parseCalendarDate("")).toBeNull();
    expect(parseCalendarDate("nope")).toBeNull();
  });
});

describe("input values", () => {
  it("follow the visitor's clock in the evening, when UTC is already on the next day", () => {
    const evening = new Date("2026-03-10T00:30:00Z"); // 21:30 on the 9th in São Paulo
    expect(todayInputValue(evening)).toBe("2026-03-09");
    expect(nowInputValue(evening)).toBe("2026-03-09T21:30");
  });
});

describe("calendarDiff", () => {
  it("counts whole years and months, then days", () => {
    expect(diff("1990-06-15", "2026-06-14")).toEqual({ years: 35, months: 11, days: 30 });
    expect(diff("1990-06-15", "2026-06-15")).toEqual({ years: 36, months: 0, days: 0 });
    expect(diff("2024-03-01", "2024-03-31")).toEqual({ years: 0, months: 0, days: 30 });
  });

  it("never goes negative when a month is shorter than the start day", () => {
    expect(diff("2023-01-31", "2023-03-01")).toEqual({ years: 0, months: 1, days: 1 });
    expect(diff("2024-01-31", "2024-02-29")).toEqual({ years: 0, months: 1, days: 0 });
  });

  it("reads a two-digit year as that year, which a date input holds while 2020 is being typed", () => {
    expect(diff("0020-01-01", "2026-01-01")).toEqual({ years: 2006, months: 0, days: 0 });
  });
});

describe("addMonths and daysBetween", () => {
  it("stay on the calendar across leap days and year ends", () => {
    expect(addMonths(date("2024-02-29"), 12)).toEqual(date("2025-02-28"));
    expect(addMonths(date("2023-11-30"), 3)).toEqual(date("2024-02-29"));
    expect(daysBetween(date("2024-02-28"), date("2024-03-01"))).toBe(2);
  });
});
