/**
 * Draws the recap card on a canvas and hands it over as a PNG download.
 *
 * Everything happens in the tab. It carries channel names and counts, never
 * video titles: those give away more than people mean to share.
 */
import type { Ranked } from "../recap";
import { number } from "./format";

const WIDTH = 1080;
const HEIGHT = 1350;
const MARGIN = 80;
const INNER = WIDTH - MARGIN * 2;
const RED = "#c51f3a";
const DISPLAY = "'Bricolage Grotesque', sans-serif";
const BODY = "'Instrument Sans', sans-serif";

export type CardImage = {
  title: string;
  label: string;
  views: number;
  top: Ranked[];
  facts: [label: string, value: string][];
  isExample: boolean;
};

type Pen = CanvasRenderingContext2D;

function write(pen: Pen, text: string, x: number, y: number, font: string, color = "#fff", maxWidth = INNER) {
  pen.font = font;
  pen.fillStyle = color;
  let line = text;
  while (pen.measureText(line).width > maxWidth && line.length > 1) line = `${line.slice(0, -2).trimEnd()}…`;
  pen.fillText(line, x, y);
}

function drawChannels(pen: Pen, top: Ranked[]) {
  const [rowHeight, start] = [92, 560];
  top.forEach(({ label, count }, i) => {
    const y = start + i * rowHeight;
    pen.fillStyle = "rgba(255,255,255,.16)";
    pen.beginPath();
    pen.roundRect(MARGIN, y, Math.max(28, (count / top[0].count) * INNER), rowHeight - 14, 18);
    pen.fill();
    write(pen, label, MARGIN + 26, y + 51, `600 36px ${BODY}`, "#fff", INNER - 210);
    pen.textAlign = "right";
    write(pen, number(count), MARGIN + INNER - 26, y + 51, `600 36px ${BODY}`);
    pen.textAlign = "left";
  });
}

function draw(pen: Pen, card: CardImage) {
  pen.fillStyle = RED;
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  write(pen, card.title, MARGIN, 140, `700 48px ${DISPLAY}`);
  write(pen, number(card.views), MARGIN - 6, 370, `800 220px ${DISPLAY}`);
  write(pen, "videos opened", MARGIN, 440, `600 44px ${BODY}`);
  drawChannels(pen, card.top);
  card.facts.forEach(([label, value], i) => {
    const x = MARGIN + (i * INNER) / card.facts.length;
    write(pen, value, x, 1132, `700 46px ${DISPLAY}`, "#fff", INNER / 3 - 20);
    write(pen, label, x, 1174, `500 28px ${BODY}`, "#ffdce1", INNER / 3 - 20);
  });
  const source = card.isExample ? "Example with invented data" : "Counted from my Google Takeout file";
  write(pen, `${source}. smallwebapps.com`, MARGIN, 1270, `500 28px ${BODY}`, "#ffdce1");
}

/** False when the browser would not make the image. */
export async function saveCardImage(card: CardImage): Promise<boolean> {
  const canvas = Object.assign(document.createElement("canvas"), { width: WIDTH, height: HEIGHT });
  const pen = canvas.getContext("2d");
  if (!pen) return false;
  await Promise.all([`800 220px ${DISPLAY}`, `600 36px ${BODY}`].map((font) => document.fonts.load(font))).catch(() => {});
  draw(pen, card);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: `youtube-recap-${card.label.replaceAll(" ", "-")}.png` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
