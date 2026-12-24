import { describe, expect, it, test } from "vitest";
import { ownerOf, parseChat, peopleIn, titleOf } from "./parse";

const utc = (...parts: Parameters<typeof Date.UTC>) => Date.UTC(...parts);
const EVENING = utc(2026, 11, 24, 21, 41);

describe("parseChat", () => {
  it.each([
    ["Android in the US", "12/24/26, 9:41\u202fPM - Ana: hi"],
    ["Android in Brazil", "24/12/2026 21:41 - Ana: hi"],
    ["Android in Germany", "24.12.26, 21:41 - Ana: hi"],
    ["Android in the Netherlands", "24-12-2026 21:41 - Ana: hi"],
    ["Android in Mexico", "24/12/26, 9:41 p. m. - Ana: hi"],
    ["Android in Sweden", "2026-12-24 21:41 - Ana: hi"],
    ["Android in Egypt", "\u200f\u0662\u0664\u200f/\u0661\u0662\u200f/\u0662\u0660\u0662\u0666، 21:41 - Ana: hi"],
    ["Android in Saudi Arabia", "24\u200f/12\u200f/2026، 9:41 م - Ana: hi"],
    ["an older Android in France", "24/12/2026 à 21:41 - Ana: hi"],
    ["Android in Indonesia", "24/12/26 21.41 - Ana: hi"],
    ["an iPhone in the US", "[12/24/26, 9:41:00 PM] Ana: hi"],
    ["an iPhone in Brazil", "\u200e[24/12/2026, 21:41:00] Ana: hi"],
    ["an iPhone in Germany", "[24.12.26, 21:41:00] Ana: hi"],
    ["an iPhone in China", "[2026/12/24 下午9:41:00] Ana: hi"],
  ])("reads the date of %s", (_where, line) => {
    expect(parseChat(line)).toEqual([{ at: EVENING, from: "Ana", text: "hi", file: null }]);
  });

  test("midnight and noon on a clock of twelve hours", () => {
    const [midnight, noon] = parseChat("1/20/26, 12:05 AM - Ana: a\n1/20/26, 12:05 PM - Ana: b");
    expect([midnight.at, noon.at]).toEqual([utc(2026, 0, 20, 0, 5), utc(2026, 0, 20, 12, 5)]);
  });

  test("keeps the lines of a long message, a link and a time inside it", () => {
    const [first, second] = parseChat("24/12/2026 21:41 - Ana: the plan:\n10:30 bus\n\nhttps://example.com/a: b\n24/12/2026 21:42 - Rui: ok");
    expect(first.text).toBe("the plan:\n10:30 bus\n\nhttps://example.com/a: b");
    expect(second).toMatchObject({ from: "Rui", text: "ok" });
  });

  test("tells what WhatsApp says from what people say", () => {
    const messages = parseChat([
      "24/12/2026 21:41 - Messages and calls are end-to-end encrypted. Tap to learn more.",
      "24/12/2026 21:41 - Ana changed the group name from “Trip” to “Trip: 2026”",
      "24/12/2026 21:42 - +55 11 99999-0000: hello",
      "24/12/2026 21:43 - Ana:",
    ].join("\n"));
    expect(messages.map(({ from }) => from)).toEqual([null, null, "+55 11 99999-0000", "Ana"]);
    expect(messages[3].text).toBe("");
  });

  test.each([
    ["Meet at 10.30 (sharp)"], ["I paid 12.50 (cash)"], ["example.com (the old site)"], ["\u0661\u0662\u0663 ريال"],
  ])("leaves %s as it was written", (text) => {
    expect(parseChat(`24/12/2026 21:41 - Ana: ${text}`)[0]).toMatchObject({ from: "Ana", text, file: null });
  });

  test("a nickname in quotes is part of a name", () => {
    expect(parseChat('24/12/2026 21:41 - João "Jota" Silva: hi')[0].from).toBe('João "Jota" Silva');
    expect(parseChat("24/12/2026 21:41 - Ana hat den Betreff zu „Reise: 2026“ geändert.")[0].from).toBeNull();
  });

  test("a piece of an iPhone chat pasted into an Android one stays where it was pasted", () => {
    const messages = parseChat("24/12/2026 21:41 - Ana: look\n[24/12/2026, 09:00:00] Bia: old\n24/12/2026 21:42 - Rui: ok");
    expect(messages.map(({ from, text }) => [from, text])).toEqual([["Ana", "look\n[24/12/2026, 09:00:00] Bia: old"], ["Rui", "ok"]]);
  });

  test("does not take the name of a group on an iPhone for a person", () => {
    const messages = parseChat([
      "[24/12/2026, 21:41:00] Family: \u200eMessages and calls are end-to-end encrypted.",
      "[24/12/2026, 21:41:01] Family: \u200eAna added you",
      "[24/12/2026, 21:42:00] Ana: hello",
      "\u200e[24/12/2026, 21:42:30] Ana: \u200eimage omitted",
    ].join("\n"));
    expect(messages.map(({ from }) => from)).toEqual([null, null, "Ana", "Ana"]);
  });

  it.each([
    ["24/12/2026 21:41 - Ana: \u200eIMG-20261224-WA0001.jpg (arquivo anexado)\nlook at this", "IMG-20261224-WA0001.jpg", "look at this"],
    ["[24/12/2026, 21:41:00] Ana: \u200e<attached: 00000012-PHOTO-2026-12-24-21-41-05.jpg>", "00000012-PHOTO-2026-12-24-21-41-05.jpg", ""],
    ["[24/12/2026, 21:41:00] Ana: look \u200e<Anhang: 00000013-AUDIO.opus>", "00000013-AUDIO.opus", "look"],
    ["24/12/2026 21:41 - Ana: Lease 2026.pdf (file attached)", "Lease 2026.pdf", ""],
    ["24/12/2026 21:41 - Ana: <Media omitted>", null, "<Media omitted>"],
    ["24/12/2026 21:41 - Ana: see notes.txt (the old one) first", null, "see notes.txt (the old one) first"],
  ])("finds the file in %s", (line, file, text) => {
    expect(parseChat(line)[0]).toMatchObject({ from: "Ana", file, text });
  });
});

describe("day or month first", () => {
  test("a day over 12 anywhere settles it for every message", () => {
    const [first] = parseChat("3/4/26, 9:00 AM - Ana: a\n3/25/26, 9:00 AM - Ana: b", "day first");
    expect(first.at).toBe(utc(2026, 2, 4, 9));
  });

  test("without one, time does not run backwards", () => {
    // Read with the month first, this goes from May back to February.
    const messages = parseChat("05/01/26, 09:00 - Ana: a\n02/02/26, 09:00 - Ana: b\n03/02/26, 09:00 - Ana: c", "month first");
    expect(messages.map(({ at }) => at)).toEqual([utc(2026, 0, 5, 9), utc(2026, 1, 2, 9), utc(2026, 1, 3, 9)]);
  });

  test("when both work, the visitor's own way", () => {
    expect(parseChat("03/04/26, 09:00 - Ana: a", "month first")[0].at).toBe(utc(2026, 2, 4, 9));
    expect(parseChat("03/04/26, 09:00 - Ana: a", "day first")[0].at).toBe(utc(2026, 3, 3, 9));
  });
});

test("a text that is no chat has no messages", () => {
  expect(parseChat("Shopping list\n- milk\n- eggs")).toEqual([]);
});

test("the owner of a chat of two is the one the file is not named after", () => {
  const people = peopleIn(parseChat("24/12/2026 21:41 - Ana: a\n24/12/2026 21:41 - Rui: b\n24/12/2026 21:42 - Ana: c"));
  expect(people).toEqual([{ name: "Ana", count: 2 }, { name: "Rui", count: 1 }]);
  expect(titleOf("WhatsApp Chat with Ana.txt")).toBe("Ana");
  expect(titleOf("WhatsApp Chat - Ana (1).zip")).toBe("Ana");
  expect(titleOf("Conversa do WhatsApp com Ana.zip")).toBe("Ana");
  expect(titleOf("_chat.txt")).toBe("WhatsApp chat");
  expect(ownerOf(people, "Ana")).toBe("Rui");
  expect(ownerOf(people, "Family")).toBe("");
});
