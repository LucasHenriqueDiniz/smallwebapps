/** Makes every page at full size, one at a time, and writes the PDF or the pictures. */
import { openPicture } from "@/lib/picture";
import { saveFile } from "@/lib/save-file";
import { zipFiles } from "@/lib/zip-files";
import { oneBit, type Look } from "./clean";
import type { PaperChoice } from "./page-size";
import { flatPage, type Page } from "./pages";
import { writePdf, type ScanPage } from "./write-pdf";
import type { Pixels } from "./warp";

const JPEG_QUALITY = 0.72;

const dayOf = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

async function encoded({ data, width, height }: Pixels, type: "image/jpeg" | "image/png"): Promise<Blob> {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  canvas.getContext("2d")!.putImageData(new ImageData(data, width, height), 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, JPEG_QUALITY));
  canvas.width = 0;
  if (!blob) throw new Error("No picture");
  return blob;
}

async function fullPage(page: Page, look: Look, choice: PaperChoice) {
  const picture = await openPicture(page.file);
  if (!picture) throw new Error("The photo no longer opens");
  try {
    return await flatPage(picture, page, look, choice, Infinity);
  } finally {
    picture.close();
  }
}

type Job = { pages: Page[]; look: Look; choice: PaperChoice; onPage: (number: number) => void };

async function* scans({ pages, look, choice, onPage }: Job): AsyncGenerator<ScanPage> {
  for (const [i, page] of pages.entries()) {
    onPage(i + 1);
    const { pixels, ratio } = await fullPage(page, look, choice);
    const { width, height } = pixels;
    const picture = look === "bw" ? { bits: oneBit(pixels) } : { jpeg: new Uint8Array(await (await encoded(pixels, "image/jpeg")).arrayBuffer()) };
    yield { width, height, ratio, ...picture };
  }
}

export async function savePdf(job: Job): Promise<string> {
  const bytes = await writePdf(scans(job), job.choice);
  const name = `scan-${dayOf(new Date())}.pdf`;
  saveFile(new File([bytes as BlobPart], name, { type: "application/pdf" }));
  return name;
}

export async function savePictures({ pages, look, choice, onPage }: Job): Promise<string> {
  const type = look === "bw" ? "image/png" : "image/jpeg";
  const files: File[] = [];
  for (const [i, page] of pages.entries()) {
    onPage(i + 1);
    const { pixels } = await fullPage(page, look, choice);
    files.push(new File([await encoded(pixels, type)], `scan-${String(i + 1).padStart(2, "0")}.${look === "bw" ? "png" : "jpg"}`, { type }));
  }
  const out = files.length === 1 ? files[0] : await zipFiles(files, `scan-${dayOf(new Date())}.zip`);
  saveFile(out);
  return out.name;
}
