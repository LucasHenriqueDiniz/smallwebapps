/**
 * Turns a poster on the page into a PNG, in the tab.
 *
 * An SVG drawn onto a canvas may not load anything, so what it needs goes in
 * first: the two fonts, and any picture already fetched for the screen.
 */
import { saveFile } from "@/lib/save-file";

const SVG = "http://www.w3.org/2000/svg";
const FONT_FACE = /@font-face\s*{[^}]*}/g;
const FONT_FILE = /url\((https:[^)]+)\)/;
/** WebKit can report an SVG as loaded before the fonts and pictures written inside it are, so it is drawn twice. */
const SECOND_COAT_MS = 150;

/** The bytes of a picture the poster points at, when the page holds them. */
type PictureBlob = (address: string) => Blob | null | undefined;

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Whether a letter of the text falls in the block's `unicode-range`, so Cyrillic is not fetched for an English title. */
function covers(block: string, text: string): boolean {
  const ranges = [...(block.match(/unicode-range:([^;}]+)/)?.[1] ?? "").matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)].map(([, from, to]) => [parseInt(from, 16), parseInt(to ?? from, 16)]);
  return ranges.length === 0 || [...text].some((letter) => ranges.some(([from, to]) => (letter.codePointAt(0) ?? 0) >= from && (letter.codePointAt(0) ?? 0) <= to));
}

/** The page's own font styles with each file written in. Without them the poster still saves, in a plain font. */
async function fontsFor(text: string): Promise<string> {
  const sheets = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href^="https://fonts.googleapis.com/"]')];
  const blocks = (await Promise.all(sheets.map(async ({ href }) => (await fetch(href)).text()))).join("").match(FONT_FACE) ?? [];
  const written = blocks.filter((block) => covers(block, text)).map(async (block) => {
    const file = block.match(FONT_FILE)?.[1];
    return file ? block.replace(file, await dataUrl(await (await fetch(file)).blob())) : "";
  });
  return (await Promise.all(written)).join("\n");
}

async function selfContained(poster: SVGSVGElement, blobOf: PictureBlob): Promise<string> {
  const { width, height } = poster.viewBox.baseVal;
  const copy = poster.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", SVG);
  copy.setAttribute("width", String(width));
  copy.setAttribute("height", String(height));
  await Promise.all([...copy.querySelectorAll("image")].map(async (image) => {
    const blob = blobOf(image.getAttribute("href") ?? "");
    if (blob) image.setAttribute("href", await dataUrl(blob));
    else image.remove();
  }));
  const style = document.createElementNS(SVG, "style");
  style.textContent = await fontsFor(copy.textContent ?? "").catch(() => "");
  copy.prepend(style);
  return new XMLSerializer().serializeToString(copy);
}

function load(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

async function toPng(poster: SVGSVGElement, blobOf: PictureBlob): Promise<Blob | null> {
  const { width, height } = poster.viewBox.baseVal;
  const image = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(await selfContained(poster, blobOf))}`);
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  pen.drawImage(image, 0, 0, width, height);
  await new Promise((resolve) => setTimeout(resolve, SECOND_COAT_MS));
  pen.drawImage(image, 0, 0, width, height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

/** The poster as a file, or null when this browser would not make it. */
export async function posterFile(poster: SVGSVGElement, name: string, blobOf: PictureBlob = () => undefined): Promise<File | null> {
  const blob = await toPng(poster, blobOf).catch(() => null);
  return blob && new File([blob], `${name}.png`, { type: "image/png" });
}

export const canShare = (file: File) => navigator.canShare?.({ files: [file] }) ?? false;

/** Opens the phone's own share sheet. Falls back to a download when it refuses; closing the sheet is not a failure. */
export async function sharePoster(file: File): Promise<void> {
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    if ((error as DOMException).name !== "AbortError") saveFile(file);
  }
}
