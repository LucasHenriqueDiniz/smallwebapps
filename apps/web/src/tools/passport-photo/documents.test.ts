import { describe, expect, it } from "vitest";
import { passportPhoto } from "@/data/catalog/passport-photo";
import { DOCUMENTS, headShare, otherDocument, sizeHint } from "./documents";
import { frameFor, onOutput } from "./geometry";
import { outputFor } from "./output";

/** A photo 3000 by 4000 with a head of 1200 pixels in the middle of it. */
const [top, chin] = [{ x: 1500, y: 900 }, { x: 1500, y: 2100 }];

const measured = DOCUMENTS.filter((doc) => doc.head);

describe("every document", () => {
  it("has its page, a size and one entry", () => {
    expect(new Set(DOCUMENTS.map((doc) => doc.id)).size).toBe(DOCUMENTS.length);
    expect(DOCUMENTS.every((doc) => doc.sources.length > 0 && doc.sources.every((url) => url.startsWith("https://")))).toBe(true);
    expect(DOCUMENTS.map((doc) => doc.country)).toContain("United States");
  });

  it.each(measured)("puts the head of $country $id within what is asked, in the pixels of the file", (doc) => {
    const frame = frameFor(top, chin, 0, doc.width / doc.height, headShare(doc));
    const output = outputFor(doc, frame);
    const head = onOutput(chin, frame, output.width, output.height).y - onOutput(top, frame, output.width, output.height).y;
    const inUnits = output.dpi ? (head / output.dpi) * 25.4 : head;
    expect(inUnits).toBeGreaterThanOrEqual(doc.head![0]);
    expect(inUnits).toBeLessThanOrEqual(doc.head![1]);
  });

  it("keeps the whole head inside the picture, with more room below than above", () => {
    for (const doc of DOCUMENTS) {
      const frame = frameFor(top, chin, 0, doc.width / doc.height, headShare(doc));
      const above = onOutput(top, frame, 100, 100).y;
      const below = 100 - onOutput(chin, frame, 100, 100).y;
      expect(above).toBeGreaterThan(1);
      expect(below).toBeGreaterThan(above);
    }
  });

  it("turns away the countries that refuse a photo made here", () => {
    expect(DOCUMENTS.filter((doc) => doc.refused).map((doc) => doc.id)).toEqual(["ca", "fr", "uk"]);
  });

  it("writes the sizes asked", () => {
    const sizes = Object.fromEntries(DOCUMENTS.map((doc) => {
      const { width, height, dpi } = outputFor(doc, frameFor(top, chin, 0, doc.width / doc.height, headShare(doc)));
      return [doc.id, [width, height, dpi]];
    }));
    expect(sizes.us).toEqual([600, 600, 300]);
    expect(sizes.au).toEqual([413, 531, 300]);
    expect(sizes.nl).toEqual([551, 709, 400]);
    expect(sizes.ca).toEqual([591, 827, 300]);
    expect(sizes.in).toEqual([630, 810, undefined]);
    // 1200 pixels of head in half the height: 2400 pixels, three by four.
    expect(sizes.nz).toEqual([1800, 2400, undefined]);
  });
});

const one = (id: string) => DOCUMENTS.find((doc) => doc.id === id)!;

describe("what the offices ask, as their pages say it", () => {
  it("gives Germany 600 dpi, and a child its own head size", () => {
    expect(one("de")).toMatchObject({ dpi: 600, head: [32, 36] });
    expect(one("de-child")).toMatchObject({ dpi: 600, head: [22, 36], name: "Visa, child aged 9 or younger" });
  });

  it("leaves Ireland to Other size", () => {
    expect(DOCUMENTS.map((doc) => doc.country)).not.toContain("Ireland");
  });

  it("keeps an Indian photo under 250 KB, from a page that opens", () => {
    expect(one("in")).toMatchObject({ kilobytes: [0, 250] });
    expect(one("in").sources.map((url) => new URL(url).hostname)).toEqual(["mportal.passportindia.gov.in", "www.indembassybern.gov.in"]);
    expect(one("in").rules.join(" ")).toContain("250 KB");
  });

  it("asks Australia's prints by the process it names", () => {
    expect(one("au").rules.join(" ")).toContain("dye sublimation");
    expect(one("au").rules.join(" ")).toContain("200 gsm");
    expect(one("au").printNote).toContain("inkjet");
  });

  it("does not offer a booth for Canada, which takes a photographer or a studio only", () => {
    const answer = passportPhoto.faq.find(({ question }) => question.includes("Canada"))!.answer;
    expect(one("ca").refused).toContain("commercial photographer or photo studio");
    expect(one("ca").refused).toContain("cropping");
    expect(answer).not.toMatch(/Canada and France|Canada[^.]*booth/);
    expect(answer).toContain("Canada takes one only from a commercial photographer or photo studio");
  });
});

describe("the size asked for when it is not one", () => {
  it.each([["mm", "between 15 and 200 mm"], ["in", "between 0.6 and 7.8 inches"]] as const)("is said in %s, with limits that work", (unit, words) => {
    expect(sizeHint(unit)).toContain(words);
    const [low, high] = sizeHint(unit).match(/\d+(\.\d+)?/g)!.map(Number);
    expect(otherDocument({ width: low, height: high, unit })).not.toBeNull();
    expect(otherDocument({ width: low * 0.9, height: high, unit })).toBeNull();
    expect(otherDocument({ width: low, height: high * 1.05, unit })).toBeNull();
  });
});

describe("a size typed in", () => {
  it("takes millimetres and inches", () => {
    expect(otherDocument({ width: 40, height: 60, unit: "mm" })).toMatchObject({ width: 40, height: 60, size: "40 × 60 mm" });
    expect(otherDocument({ width: 2, height: 2, unit: "in" })).toMatchObject({ width: 50.8, height: 50.8 });
  });

  it("is nothing when no photo has it", () => {
    for (const side of [0, -3, 14, 201, NaN]) expect(otherDocument({ width: side, height: 45, unit: "mm" })).toBeNull();
  });
});
