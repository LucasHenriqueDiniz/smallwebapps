import { logoPlace, QUIET } from "./draw";

/** Pixels of the copy that is read back. A code with a lot in it needs a closer look, like it does from a phone. */
const CHECKED_AT = [640, 1280, 2400];
const LOGO_PIXELS = 480;

function load(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = source;
  return image.decode().then(() => image);
}

/** Draws the code this many pixels wide. The logo goes on by itself: Safari leaves a picture inside an SVG out. */
export async function paint(svg: string, size: number, logo: string, pixels: number): Promise<HTMLCanvasElement> {
  const canvas = Object.assign(document.createElement("canvas"), { width: pixels, height: pixels });
  const context = canvas.getContext("2d")!;
  // Firefox draws an SVG only when it says how large it is.
  const sized = svg.replace("<svg ", `<svg width="${pixels}" height="${pixels}" `);
  context.drawImage(await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`), 0, 0, pixels, pixels);
  if (logo) {
    const picture = await load(logo);
    const { at, side } = logoPlace(size);
    const unit = pixels / (size + QUIET * 2);
    const scale = Math.min((side * unit) / picture.width, (side * unit) / picture.height);
    const [width, height] = [picture.width * scale, picture.height * scale];
    context.drawImage(picture, (at + side / 2) * unit - width / 2, (at + side / 2) * unit - height / 2, width, height);
  }
  return canvas;
}

/** Reads the finished picture the way a phone does. False means a phone may not manage. */
export async function readsBack(svg: string, size: number, logo: string, payload: string): Promise<boolean> {
  const { default: jsQR } = await import("jsqr");
  for (const pixels of CHECKED_AT) {
    const canvas = await paint(svg, size, logo, pixels);
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, pixels, pixels);
    if (jsQR(data, pixels, pixels)?.data === payload) return true;
  }
  return false;
}

export async function pngOf(svg: string, size: number, logo: string, pixels: number): Promise<File> {
  const canvas = await paint(svg, size, logo, pixels);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no room for the picture");
  return new File([blob], "qr-code.png", { type: "image/png" });
}

/** The logo as a small PNG that can live inside the file. Null when the browser cannot open it. */
export async function readLogo(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const picture = await load(url);
    const [width, height] = [picture.naturalWidth || LOGO_PIXELS, picture.naturalHeight || LOGO_PIXELS];
    const scale = Math.min(1, LOGO_PIXELS / Math.max(width, height));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(width * scale), height: Math.round(height * scale) });
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
