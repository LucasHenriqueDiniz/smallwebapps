import { describe, expect, it } from "vitest";
import { convertWallTime, instantInZone, wallTimeAt } from "./zoned-time";

const instant = (wallTime: string, zone: string) => instantInZone(wallTime, zone).toISOString();

describe("convertWallTime", () => {
  it("reads the time in the zone it came from, not the browser's", () => {
    expect(convertWallTime("2026-07-01T12:00", "Asia/Tokyo", "America/New_York")).toBe("Tue, Jun 30, 11:00 PM");
  });

  it.each(["America/New_York", "Asia/Tokyo", "Asia/Kolkata", "Pacific/Auckland", "UTC"])(
    "shows %s the time that was typed for it",
    (zone) => {
      expect(convertWallTime("2026-07-01T12:00", zone, zone)).toBe("Wed, Jul 1, 12:00 PM");
      expect(convertWallTime("2026-01-15T00:30", zone, zone)).toBe("Thu, Jan 15, 12:30 AM");
    },
  );

  it("answers with a dash for a time it cannot read", () => {
    expect(convertWallTime("", "UTC", "UTC")).toBe("—");
  });
});

describe("wallTimeAt", () => {
  it("gives the time on the zone's own clocks", () => {
    const noonInSaoPaulo = new Date("2026-07-01T15:00:40Z");
    expect(wallTimeAt(noonInSaoPaulo, "America/Sao_Paulo")).toBe("2026-07-01T12:00");
    expect(wallTimeAt(noonInSaoPaulo, "Asia/Tokyo")).toBe("2026-07-02T00:00");
  });
});

describe("instantInZone", () => {
  it("survives a year still being typed", () => {
    expect(instant("0002-07-01T12:00", "UTC")).toBe("0002-07-01T12:00:00.000Z");
  });

  it("uses the offset in force on each side of a daylight saving change", () => {
    expect(instant("2026-03-08T01:59", "America/New_York")).toBe("2026-03-08T06:59:00.000Z");
    expect(instant("2026-03-08T03:00", "America/New_York")).toBe("2026-03-08T07:00:00.000Z");
    expect(instant("2026-01-15T12:00", "Europe/London")).toBe("2026-01-15T12:00:00.000Z");
    expect(instant("2026-07-15T12:00", "Europe/London")).toBe("2026-07-15T11:00:00.000Z");
  });

  it("moves a time the clocks skip forward by the gap", () => {
    expect(instant("2026-03-08T02:30", "America/New_York")).toBe("2026-03-08T07:30:00.000Z");
  });

  it("takes the first pass of a time the clocks repeat", () => {
    expect(instant("2026-11-01T01:30", "America/New_York")).toBe("2026-11-01T05:30:00.000Z");
    expect(instant("2026-11-01T02:00", "America/New_York")).toBe("2026-11-01T07:00:00.000Z");
  });
});
