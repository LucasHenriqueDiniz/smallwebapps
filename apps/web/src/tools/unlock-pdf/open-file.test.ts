import { describe, expect, it } from "vitest";
import { headline, wrongPassword, type Entry } from "./open-file";

const entry = (state: Entry["state"], name = "june.pdf"): Entry => ({ file: new File([], name), state, copy: null });

describe("what the page says about the PDFs", () => {
  it("names the one thing left to do first", () => {
    expect(headline([entry("open"), entry("locked"), entry("free")])).toBe("1 of 3 PDFs needs a password");
    expect(headline([entry("locked"), entry("locked")])).toBe("2 of 2 PDFs need a password");
    expect(headline([entry("open"), entry("free")])).toBe("1 of 2 PDFs are open now");
  });

  it("speaks of one file as one file", () => {
    expect(["open", "locked", "free", "damaged"].map((state) => headline([entry(state as Entry["state"])]))).toEqual([
      "Your PDF is open", "This PDF has a password", "This PDF had no password", "This file could not be opened",
    ]);
  });

  it("says which file is still shut after a password that opened the others", () => {
    expect(wrongPassword([entry("open"), entry("locked", "july.pdf")])).toBe("That password did not open july.pdf. Try the next one.");
    expect(wrongPassword([entry("locked")])).toBe("That password does not open it. Capital letters count.");
    expect(wrongPassword([entry("open")])).toBe("");
  });
});
