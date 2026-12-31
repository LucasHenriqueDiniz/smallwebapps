import { describe, expect, it } from "vitest";
import { checked, stillThere, unread } from "./report";

describe("what the page says", () => {
  it("says that every page is a picture", () => {
    expect([checked(1), checked(2), checked(9)]).toEqual([
      "Checked: the page is a picture now, with no text left in it.",
      "Checked: both pages are pictures now, with no text left in them.",
      "Checked: all 9 pages are pictures now, with no text left in them.",
    ]);
  });

  it("names where a covered word is left, and how many more there are", () => {
    const found = Array.from({ length: 8 }, (_, i) => ({ term: `word${i}`, pages: [7, 9] }));
    const { shown, more } = stillThere(found);
    expect(shown[0]).toEqual({ text: "“word0” is also on pages 7 and 9, not covered.", page: 7 });
    expect([shown.length, more]).toEqual([6, 2]);
    expect(unread(1)).toContain("One box has no words under it");
  });
});
