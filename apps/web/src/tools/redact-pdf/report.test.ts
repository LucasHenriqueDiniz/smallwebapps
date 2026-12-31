import { describe, expect, it } from "vitest";
import { bare, checked, partly, stillThere, unread } from "./report";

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

  it("names the words only partly covered in one line for each page", () => {
    const words = ["Invoice", "Wolfgang", "Zimmermann", "Quokka", "Street"];
    const said = (count: number) => partly([{ page: 1, words: words.slice(0, count) }]).shown[0];
    expect(said(1)).toEqual({ text: "“Invoice” on page 1 is only partly covered.", page: 1 });
    expect(said(2).text).toBe("“Invoice” and “Wolfgang” on page 1 are only partly covered.");
    expect(said(3).text).toBe("“Invoice”, “Wolfgang”, and “Zimmermann” on page 1 are only partly covered.");
    expect(said(4).text).toBe("“Invoice”, “Wolfgang”, “Zimmermann”, and 1 more word on page 1 are only partly covered.");
    expect(said(5).text).toBe("“Invoice”, “Wolfgang”, “Zimmermann”, and 2 more words on page 1 are only partly covered.");
  });

  it("shows three pages and counts the rest", () => {
    const cut = (count: number) => Array.from({ length: count }, (_, i) => ({ page: i + 1, words: ["word"] }));
    expect(partly(cut(3))).toMatchObject({ rest: "" });
    expect([partly(cut(4)).shown.map(({ page }) => page), partly(cut(4)).rest]).toEqual([[1, 2, 3], "Words on 1 more page are only partly covered."]);
    expect(partly(cut(5)).rest).toBe("Words on 2 more pages are only partly covered.");
  });

  it("says which page has boxes with no words under them", () => {
    expect([bare({ page: 4, boxes: 1 }), bare({ page: 4, boxes: 2 })]).toEqual([
      "A box on page 4 has no words under it. Check that it is where you want it.",
      "2 boxes on page 4 have no words under them. Check that they are where you want them.",
    ]);
  });
});
