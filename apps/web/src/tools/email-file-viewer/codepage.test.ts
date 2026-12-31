import { expect, test } from "vitest";
import { ansiLabelOf } from "./codepage";

test("old 8-bit text is read in the alphabet of the language the message was written in", () => {
  // As Outlook in Japanese saves it: the internet codepage is the one of the body it sends, not of its own strings.
  expect(ansiLabelOf({ messageLocaleId: 1041, internetCodepage: 50220 })).toBe("shift_jis");
  expect(ansiLabelOf({ messageLocaleId: 1041, internetCodepage: 20127 })).toBe("shift_jis");
  expect(ansiLabelOf({ messageLocaleId: 1049, internetCodepage: 65001 })).toBe("windows-1251");
  expect(ansiLabelOf({ messageLocaleId: 0x0404 })).toBe("big5");
  expect(ansiLabelOf({ messageLocaleId: 0x0804 })).toBe("gbk");
});

test("what the message says of itself comes before its language, and a western language says the least", () => {
  expect(ansiLabelOf({ messageCodepage: 1251, messageLocaleId: 1041 })).toBe("windows-1251");
  expect(ansiLabelOf({ messageLocaleId: 1033, internetCodepage: 1251 })).toBe("windows-1251");
  expect(ansiLabelOf({ messageLocaleId: 1046, internetCodepage: 28591 })).toBe("windows-1252");
  expect(ansiLabelOf({ internetCodepage: 50220 })).toBe("shift_jis");
  expect(ansiLabelOf({})).toBe("windows-1252");
});
