import { describe, expect, it } from "vitest";
import { formatPdfDate } from "@/tools/pdf-metadata/pdf-date";

const inSaoPaulo = (raw: string) => formatPdfDate(raw, "en-US", "America/Sao_Paulo").replace(/\s/g, " ");

describe("formatPdfDate", () => {
  it.each([
    ["D:20260701195800Z", "7/1/2026, 4:58:00 PM GMT-3"],
    ["D:20260701195800Z00'00'", "7/1/2026, 4:58:00 PM GMT-3"],
    ["D:20260701165800-03'00'", "7/1/2026, 4:58:00 PM GMT-3"],
    ["D:20260701215800+02'00", "7/1/2026, 4:58:00 PM GMT-3"],
    ["D:20260702012800+0530", "7/1/2026, 4:58:00 PM GMT-3"],
    ["20260701195800Z", "7/1/2026, 4:58:00 PM GMT-3"],
    ["D:20260701195800", "7/1/2026, 7:58:00 PM (no time zone in the file)"],
    ["D:202607011958", "7/1/2026, 7:58:00 PM (no time zone in the file)"],
  ])("shows %s as %s", (raw, shown) => {
    expect(inSaoPaulo(raw)).toBe(shown);
  });

  it.each(["D:2026", "D:20260701", "D:2026-07-01T10:00:00", "D:20261301000000", "July 1, 2026"])("invents nothing for %s", (raw) => {
    expect(inSaoPaulo(raw)).toBe(raw);
  });
});
