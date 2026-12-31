/** What the list says and what gets saved. */
import type { Converted, Photo } from "./convert";

export const isConverted = (photo: Photo): photo is Converted => photo.problem === null;

export const jpgName = (name: string) => `${name.replace(/\.[^.]*$/, "") || "photo"}.jpg`;

/** The file to save. Choosing about the notes only picks between two that are ready. */
export const fileOf = (photo: Converted, keepsNotes: boolean) =>
  new File([keepsNotes ? photo.kept : photo.bare], jpgName(photo.original.name), { type: "image/jpeg" });

export function headline(photos: readonly Photo[]): string {
  const ready = photos.filter(isConverted).length;
  const failed = photos.length - ready;
  const done = ready === 1 ? "1 JPG is ready" : `${ready} JPGs are ready`;
  return failed > 0 ? `${done}, ${failed} ${failed === 1 ? "file was" : "files were"} not converted` : done;
}
