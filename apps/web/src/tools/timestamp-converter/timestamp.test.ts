import { describe, expect, it } from "vitest";
import { timestampToDate } from "@/tools/timestamp-converter/timestamp";

const iso = (timestamp: number) => timestampToDate(timestamp).toISOString();

describe("timestampToDate", () => {
  it("reads seconds with a fraction as seconds", () => {
    expect(iso(1717200000.123)).toBe("2024-06-01T00:00:00.123Z");
    expect(iso(1717200000.5)).toBe("2024-06-01T00:00:00.500Z");
    expect(iso(-1.5)).toBe("1969-12-31T23:59:58.500Z");
  });

  it("lands on the exact millisecond for every fraction, and does not round up to the next one", () => {
    for (let ms = 0; ms < 1000; ms++) {
      const fraction = String(ms).padStart(3, "0");
      expect(iso(Number(`1717200000.${fraction}`))).toBe(`2024-06-01T00:00:00.${fraction}Z`);
    }
    expect(iso(1717200000.9999)).toBe("2024-06-01T00:00:00.999Z");
  });

  it("switches to milliseconds at 13 digits, fraction and sign left out of the count", () => {
    expect(iso(1717200000)).toBe("2024-06-01T00:00:00.000Z");
    expect(iso(1717200000123)).toBe("2024-06-01T00:00:00.123Z");
    expect(iso(1717200000123.9)).toBe("2024-06-01T00:00:00.123Z");
    expect(iso(-1717200000)).toBe("1915-08-03T00:00:00.000Z");
    expect(iso(999999999999)).toBe("+033658-09-27T01:46:39.000Z");
    expect(iso(1000000000000)).toBe("2001-09-09T01:46:40.000Z");
  });
});
