/**
 * Writes the icon files in public/ from the drawings in src/lib/logo.ts.
 *
 *   pnpm --dir apps/web run make:icons
 *
 * Run it after changing the mark, and commit what it writes.
 */
import fs from "node:fs";
import sharp from "sharp";
import { antMark, antTab } from "../src/lib/logo.ts";

const PUBLIC = new URL("../public/", import.meta.url);
const INK = "#101f45";
const SKY = "#d3e4ff";

const svg = (box, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}">${body}</svg>`;
const write = (name, data) => fs.writeFileSync(new URL(name, PUBLIC), data);

async function png(drawing, size) {
  const box = Number(drawing.match(/viewBox="0 0 (\d+)/)[1]);
  return sharp(Buffer.from(drawing), { density: (72 * size) / box }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
}

/** The mark in the middle of a square, taking up `share` of it. */
const framed = (share, ground = "") => svg(64, `${ground}<g transform="translate(${32 * (1 - share)} ${32 * (1 - share)}) scale(${share})">${antMark(INK)}</g>`);

/** An .ico is a small directory in front of PNG files. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i;
    head.writeUInt8(size, entry);
    head.writeUInt8(size, entry + 1);
    head.writeUInt16LE(1, entry + 4);
    head.writeUInt16LE(32, entry + 6);
    head.writeUInt32LE(data.length, entry + 8);
    head.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map(({ data }) => data)]);
}

const tab = svg(16, antTab(INK));
// The browser says whether its tabs are dark; the ink follows.
write("favicon.svg", svg(16, `<style>svg{color:${INK}}@media(prefers-color-scheme:dark){svg{color:#fff}}</style>${antTab("currentColor")}`));
write("favicon.ico", ico(await Promise.all([[16, tab], [32, tab], [48, framed(0.94)]].map(async ([size, drawing]) => ({ size, data: await png(drawing, size) })))));
write("favicon-96x96.png", await png(framed(0.9), 96));

// These sit on a ground of their own: phones cut them to a circle or a rounded square.
const ground = `<rect width="64" height="64" fill="${SKY}"/>`;
write("apple-touch-icon.png", await png(framed(0.7, ground), 180));
write("web-app-manifest-192x192.png", await png(framed(0.6, ground), 192));
write("web-app-manifest-512x512.png", await png(framed(0.6, ground), 512));
