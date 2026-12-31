import { describe, expect, it } from "vitest";
import { alsoPictured, checked, stillThere, unread } from "./report";

describe("what the page says", () => {
  it("counts the covered pages, or says that all are pictures", () => {
    expect([checked(1, 1, 4), checked(3, 4, 9), checked(2, 9, 9), checked(1, 2, 2)]).toEqual([
      "Checked: the covered page has no text left in it.",
      "Checked: the 3 covered pages have no text left in them.",
      "Checked: all 9 pages are pictures now, with no text left in them.",
      "Checked: both pages are pictures now, with no text left in them.",
    ]);
  });

  it("says why a page without a box became a picture", () => {
    expect(alsoPictured([{ page: 2, why: "annotations" }, { page: 5, why: "annotations" }, { page: 3, why: "layers" }])).toEqual([
      "Pages 2 and 5 also became pictures, because they have form fields or comments.",
      "Page 3 also became a picture, because it has layers.",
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
