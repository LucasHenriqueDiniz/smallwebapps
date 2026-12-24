#!/usr/bin/env node
/**
 * Draws the two sample files the home page lets a visitor pick up: a scanned
 * letter and a photo with EXIF data. Everything in them is invented. The third,
 * the Takeout archive, is generated in the browser by tools/tubetrace/sample.ts.
 *
 *   node scripts/make-samples.mjs     # writes public/samples/
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

const OUT = fileURLToPath(new URL("../public/samples/", import.meta.url));
const [WIDTH, HEIGHT] = [1600, 1200];
const [PAGE_WIDTH, PAGE_HEIGHT] = [1240, 1754];

const pine = (x, y, size) =>
  `<path d="M${x} ${y - size * 3}l${size} ${size * 1.3}h-${size * 0.4}l${size * 0.7} ${size}h-${size * 0.5}l${size * 0.7} ${size}h-${size * 3}l${size * 0.7}-${size}h-${size * 0.5}l${size * 0.7}-${size}h-${size * 0.4}z" fill="#1d3b2f"/>`;

const photo = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#f2a65a"/><stop offset="1" stop-color="#ffe3b8"/></linearGradient></defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#sky)"/>
  <circle cx="1210" cy="330" r="92" fill="#fff6e4"/>
  <path d="M0 560l240-210 170 130 230-290 270 330 180-170 230 210 280-200v700H0z" fill="#b8693c"/>
  <path d="M640 190l84 103-52 22-30-26-44 40-34-41z" fill="#fff1de"/>
  <path d="M0 690c260-70 420-60 700-20s560 20 900-50v580H0z" fill="#6d3d28"/>
  <path d="M0 770h1600v190H0z" fill="#e8b27c"/><path d="M0 812h980v8H0zM520 862h1080v8H520zM0 910h620v8H0z" fill="#fff0da"/>
  ${[90, 210, 330, 1290, 1400, 1520].map((x, i) => pine(x, 800 + (i % 2) * 26, 56 + (i % 3) * 12)).join("")}
  <path d="M0 930c420-50 980-50 1600 10v260H0z" fill="#2d2a1f"/>
  <path d="M688 560h40v560h-40zM1010 560h40v560h-40z" fill="#5a3a22"/>
  <rect x="560" y="560" width="620" height="330" rx="14" fill="#f3ead6"/>
  <g font-family="Helvetica, Arial, sans-serif" fill="#20241f" text-anchor="middle">
    <text x="870" y="670" font-size="92" font-weight="700">LAKE TRAIL</text>
    <text x="870" y="762" font-size="70">2.4 km</text>
    <text x="870" y="846" font-size="58">No camping</text>
  </g>
</svg>`;

const LETTER = [
  "Dear tenant,",
  "",
  "The water will be off on Tuesday from 9 am to 1 pm while the",
  "plumber replaces the main valve in the basement. Please fill a",
  "few bottles the evening before and keep the taps closed.",
  "",
  "If you have a washing machine, do not start it before 2 pm. The",
  "first water may look brown for a minute or two. Let it run until",
  "it clears.",
  "",
  "The lift is not affected. If you need to be home for the plumber,",
  "leave a note at the front desk by Monday.",
  "",
  "Kind regards,",
  "The caretaker, Building 4",
];

const page = `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}">
  <g transform="rotate(-.6 620 877)" font-family="Georgia, 'Times New Roman', serif" fill="#2a2a2e">
    <text x="130" y="230" font-size="52" font-weight="700">NOTICE TO ALL TENANTS</text>
    <text x="130" y="290" font-size="30">Example letter. Nobody sent it.</text>
    <path d="M130 330h980" stroke="#2a2a2e" stroke-width="3"/>
    ${LETTER.map((line, i) => `<text x="130" y="${420 + i * 54}" font-size="33">${line}</text>`).join("")}
    <circle cx="960" cy="1330" r="112" fill="none" stroke="#5a4a9c" stroke-width="7" opacity=".6"/>
    <text x="960" y="1345" font-size="40" text-anchor="middle" fill="#5a4a9c" opacity=".7">RECEIVED</text>
  </g>
</svg>`;

await sharp(Buffer.from(photo))
  .jpeg({ quality: 78, mozjpeg: true })
  .withExif({
    IFD0: { Make: "Example", Model: "Sample Camera", Software: "smallwebapps.com sample", DateTime: "2026:08:14 18:42:07" },
    IFD2: { DateTimeOriginal: "2026:08:14 18:42:07", ExposureTime: "1/250", FNumber: "28/10", ISOSpeedRatings: "200", FocalLength: "26/1" },
    IFD3: { GPSLatitudeRef: "N", GPSLatitude: "46/1 1/1 1452/100", GPSLongitudeRef: "E", GPSLongitude: "7/1 44/1 5676/100", GPSAltitudeRef: "0", GPSAltitude: "2090/1" },
  })
  .toFile(`${OUT}photo.jpg`);

const paper = await sharp({
  create: { width: PAGE_WIDTH, height: PAGE_HEIGHT, channels: 3, noise: { type: "gaussian", mean: 236, sigma: 7 } },
}).png().toBuffer();
const scan = await sharp(paper).composite([{ input: Buffer.from(page), blend: "multiply" }]).blur(0.6).greyscale(false).jpeg({ quality: 62, mozjpeg: true }).toBuffer();
const pdf = await PDFDocument.create();
pdf.setTitle("Example scan");
const image = await pdf.embedJpg(scan);
pdf.addPage([595, 842]).drawImage(image, { x: 0, y: 0, width: 595, height: 842 });
await writeFile(`${OUT}scan.pdf`, await pdf.save());
