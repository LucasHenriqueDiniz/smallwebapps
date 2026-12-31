import { describe, expect, it } from "vitest";
import { formatTime, parseTime, spokenTime } from "./time";

describe("formatTime", () => {
  it("writes minutes and tenths, and hours only when there are any", () => {
    expect([0, 11.8, 83.44, 3600, 3723.5].map((s) => formatTime(s))).toEqual(["0:00.0", "0:11.8", "1:23.4", "1:00:00.0", "1:02:03.5"]);
  });

  it("never shows sixty seconds", () => {
    expect(formatTime(59.96)).toBe("1:00.0");
    expect(formatTime(3599.999, 2)).toBe("1:00:00.00");
  });

  it("can leave the decimals out or write two", () => {
    expect(formatTime(72, 0)).toBe("1:12");
    expect(formatTime(5.05, 2)).toBe("0:05.05");
  });
});

describe("parseTime", () => {
  it("reads the ways people write a time", () => {
    expect(["1:23.4", "83.4", "0:01:23", "90", "1:00:00", " 0:05 ", "1:23,4", ".5", "7."].map(parseTime)).toEqual([83.4, 83.4, 83, 90, 3600, 5, 83.4, 0.5, 7]);
  });

  it("turns rubbish down", () => {
    expect(["", " ", "abc", "1:2:3:4", "1:75", "1:-2", "-3", "1.5:00", "1::2", "1e3", "Infinity"].map(parseTime)).toEqual(Array(11).fill(null));
  });
});

describe("spokenTime", () => {
  it("says it in words", () => {
    expect([0, 1, 83.4, 120, 3601].map((s) => spokenTime(s))).toEqual(["0 seconds", "1 second", "1 minute 23.4 seconds", "2 minutes", "1 hour 1 second"]);
  });
});
