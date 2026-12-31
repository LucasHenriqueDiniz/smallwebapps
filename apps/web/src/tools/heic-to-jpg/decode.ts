/** Getting the pixels of the main picture out of libheif, which joins the tiles and turns it. */
import { onWhite } from "./colour";

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };

type HeifImage = {
  get_width: () => number;
  get_height: () => number;
  is_primary: () => boolean;
  has_alpha_channel: () => boolean;
  display: (target: Pixels, done: (drawn: Pixels | null) => void) => void;
  free: () => void;
};
export type Libheif = { HeifDecoder: new () => { decode: (bytes: Uint8Array) => HeifImage[] } };

async function draw(image: HeifImage): Promise<Pixels> {
  const [width, height] = [image.get_width(), image.get_height()];
  const target = { data: new Uint8ClampedArray(width * height * 4), width, height };
  await new Promise<void>((resolve, reject) => image.display(target, (drawn) => (drawn ? resolve() : reject(new Error("Not decoded")))));
  if (image.has_alpha_channel()) onWhite(target.data);
  return target;
}

/** One decoder for every file: it lets go of the last one when it reads the next. */
export function photoDecoder(libheif: Libheif): (bytes: Uint8Array) => Promise<Pixels> {
  const decoder = new libheif.HeifDecoder();
  return async (bytes) => {
    const images = decoder.decode(bytes);
    try {
      const main = images.find((image) => image.is_primary()) ?? images[0];
      if (!main) throw new Error("No picture");
      return await draw(main);
    } finally {
      images.forEach((image) => image.free());
    }
  };
}
