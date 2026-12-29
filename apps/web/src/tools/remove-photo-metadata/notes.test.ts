import { describe, expect, it } from "vitest";
import { headline } from "./headline";
import { formatTaken, notesIn } from "./notes";

describe("what a photo carried", () => {
  it("puts the place, the camera, the date and the names apart", () => {
    const notes = notesIn({
      Make: "Canon", Model: "Canon EOS R6", latitude: -23.5505, longitude: -46.6333, GPSLatitude: [23, 33, 1.8],
      DateTimeOriginal: new Date(2026, 7, 14, 18, 2), Artist: "Ana", SerialNumber: 90210, Orientation: 6,
    });
    expect(notes).toEqual({
      place: "23.5505° S, 46.6333° W", camera: "Canon EOS R6", taken: "14 Aug 2026, 18:02", others: ["Ana", "90210"], count: 6,
    });
  });

  it("does not count the note that turns the photo, which stays", () => {
    expect(notesIn({ Orientation: "Rotate 90 CW" }).count).toBe(0);
    expect(notesIn(undefined).count).toBe(0);
  });

  it("does not invent a place or a date out of broken ones", () => {
    const notes = notesIn({ latitude: Number.NaN, longitude: 7, DateTimeOriginal: new Date("no") });
    expect([notes.place, notes.taken]).toEqual([null, null]);
  });

  it("writes hours and minutes with two digits", () => {
    expect(formatTaken(new Date(2026, 0, 3, 7, 5))).toBe("3 Jan 2026, 07:05");
  });
});

describe("the headline", () => {
  const nothing = notesIn(undefined);
  const placed = notesIn({ latitude: 1, longitude: 1, GPSLatitude: 1 });
  const dated = notesIn({ Make: "Phone" });

  it("starts with the place, which is what people come for", () => {
    expect(headline([placed, dated, nothing])).toBe("1 of 3 photos said where they were taken");
    expect(headline([placed])).toBe("This photo said where it was taken");
    expect(headline([dated, nothing])).toBe("1 of 2 photos had notes, none with a place");
    expect(headline([nothing])).toBe("There was nothing to read in this photo");
  });
});
