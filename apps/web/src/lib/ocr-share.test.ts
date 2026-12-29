import { describe, expect, it } from "vitest";
import { ocrShare, READING } from "./ocr-share";

describe("ocrShare", () => {
  it("only moves forward, from the first download to the last page", () => {
    const loading = ["loading tesseract core", "initializing tesseract", "loading language traineddata", "initializing api"]
      .flatMap((status) => [0, 1].map((progress) => ocrShare({ status, progress })));
    const reading = [1, 2, 3].flatMap((page) => [0, 0.5, 1].map((progress) => ocrShare({ status: READING, progress }, page, 3)));
    const shares = [...loading, ...reading] as number[];

    expect(shares[0]).toBe(0);
    expect(shares.at(-1)).toBe(1);
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
  });

  it("ignores a report it does not know", () => {
    expect(ocrShare({ status: "initialized tesseract", progress: 1 })).toBeNull();
  });
});
