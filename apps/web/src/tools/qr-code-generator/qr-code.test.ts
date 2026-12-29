import jsQR from "jsqr";
import sharp from "sharp";
import { describe, expect, it, test } from "vitest";
import { matrixOf } from "./code";
import { EMPTY, linkOf, payloadOf } from "./content";
import { colorProblem, drawCode, logoSide, QUIET, withLogo, type Shape } from "./draw";

/** Draws it, photographs it and reads it, like a phone would. */
async function scan(payload: string, shape: Shape, logo = "", colors = { ink: "#101f45", paper: "#ffffff" }) {
  const matrix = (await matrixOf(payload, logo !== ""))!;
  const plain = drawCode(matrix, { shape, ...colors, hasLogo: logo !== "" });
  const { data, info } = await sharp(Buffer.from(logo ? withLogo(plain, matrix.size, logo) : plain), { density: 1000 }).resize(500).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
}

const redSquare = async () => `data:image/png;base64,${(await sharp({ create: { width: 200, height: 200, channels: 3, background: "#c51f3a" } }).png().toBuffer()).toString("base64")}`;

describe("a code can be read", () => {
  const LINK = "https://example.com/menu?table=12&lang=pt";

  it.each<Shape>(["squares", "rounded", "dots"])("drawn in %s", async (shape) => {
    expect(await scan(LINK, shape)).toBe(LINK);
  });

  it.each<Shape>(["squares", "rounded", "dots"])("drawn in %s, with a logo over its middle", async (shape) => {
    expect(await scan(LINK, shape, await redSquare())).toBe(LINK);
  });

  // The number of marks a reader steers by grows with the text.
  it.each([12, 60, 300, 900, 1800])("in dots, with %i letters", async (length) => {
    const text = "Lake trail. ".repeat(200).slice(0, length).trim();
    expect(await scan(text, "dots")).toBe(text);
  });

  test("in two colours", async () => {
    expect(await scan(LINK, "rounded", "", { ink: "#8d3608", paper: "#fde4d1" })).toBe(LINK);
  });

  test("with accents and emoji", async () => {
    expect(await scan("Pão de queijo às 16h 🧀", "squares")).toBe("Pão de queijo às 16h 🧀");
  });
});

test("the hole for a logo is in the middle and leaves the three corners alone", () => {
  for (const size of [21, 25, 57, 177]) {
    expect((size - logoSide(size)) % 2).toBe(0);
    expect((size - logoSide(size)) / 2).toBeGreaterThan(7);
  }
});

test("there is room around the code for a reader to find it", () => {
  const svg = drawCode({ size: 21, isDark: () => true }, { shape: "squares", ink: "#000000", paper: "#ffffff", hasLogo: false });
  expect(svg).toContain(`viewBox="0 0 ${21 + QUIET * 2} ${21 + QUIET * 2}"`);
  expect(svg).toContain(`M${QUIET} ${QUIET}h21`);
});

test("too much text gives no code", async () => {
  expect(await matrixOf("a".repeat(3000), false)).toBeNull();
});

describe("what goes inside", () => {
  test("a link gets its https, unless it says something else", () => {
    expect(["example.com", " example.com/a?b=1 ", "http://example.com", "mailto:ana@example.com", "hello", "tel:900100200"].map(linkOf))
      .toEqual(["https://example.com", "https://example.com/a?b=1", "http://example.com", "mailto:ana@example.com", "hello", "tel:900100200"]);
    expect(["example.com:8080/menu", "ana@example.com", "example.com?email=ana@example.com"].map(linkOf))
      .toEqual(["https://example.com:8080/menu", "mailto:ana@example.com", "https://example.com?email=ana@example.com"]);
  });

  test("a network with awkward letters in its name and password", () => {
    const wifi = { name: 'Café; "2"', password: "a:b,c\\d", security: "WPA" as const, isHidden: false };
    expect(payloadOf("wifi", { ...EMPTY, wifi })).toBe('WIFI:T:WPA;S:Café\\; \\"2\\";P:a\\:b\\,c\\\\d;;');
    expect(payloadOf("wifi", { ...EMPTY, wifi: { ...wifi, name: "Guest", security: "nopass", isHidden: true } })).toBe("WIFI:T:nopass;S:Guest;H:true;;");
    expect(payloadOf("wifi", { ...EMPTY, wifi: { ...wifi, password: "" } })).toBe("");
  });

  test("a contact, with only what was filled in", () => {
    const card = payloadOf("contact", { ...EMPTY, contact: { ...EMPTY.contact, name: "Ana Maria Lopes", phone: "+351 900 000 000", company: "Lopes, Lda" } });
    expect(card.split("\r\n")).toEqual(["BEGIN:VCARD", "VERSION:3.0", "N:Lopes;Ana Maria;;;", "FN:Ana Maria Lopes", "ORG:Lopes\\, Lda", "TEL;TYPE=CELL:+351 900 000 000", "END:VCARD"]);
  });

  test("nothing yet", () => {
    expect((["link", "wifi", "contact", "text"] as const).map((kind) => payloadOf(kind, EMPTY))).toEqual(["", "", "", ""]);
  });
});

test("colours a phone has trouble with", () => {
  expect(colorProblem("#101f45", "#ffffff")).toBe("");
  expect(colorProblem("#ffffff", "#101f45")).toContain("lighter than its background");
  expect(colorProblem("#ff9142", "#ffffff")).toContain("too close");
});
