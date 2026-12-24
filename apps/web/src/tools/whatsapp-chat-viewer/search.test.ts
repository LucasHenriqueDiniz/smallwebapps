import { expect, test } from "vitest";
import { find, folded } from "./search";

const search = (text: string, wanted: string) => find([folded(text)], wanted)[0]?.at;

test("accents and capitals do not count, and places do not move", () => {
  expect(search("Amanhã VOCÊ vem?", "voce")).toBe(7);
  expect(search("straße 5 🧀 às sete", "AS SETE")).toBe("straße 5 🧀 ".length);
});

test("a letter that is another letter does not match", () => {
  expect(search("하루", "한")).toBeUndefined();
  expect(search("か", "が")).toBeUndefined();
  expect(search("オレンジ が好き", "が")).toBe(5);
});
