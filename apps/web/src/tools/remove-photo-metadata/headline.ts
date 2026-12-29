import type { Notes } from "./notes";

/** The one thing to know about the photos that went in. */
export function headline(all: readonly Notes[]): string {
  const withPlace = all.filter(({ place }) => place !== null).length;
  const withNotes = all.filter(({ count }) => count > 0).length;
  if (all.length === 1) {
    if (withPlace) return "This photo said where it was taken";
    return withNotes ? "This photo had notes, but no place" : "There was nothing to read in this photo";
  }
  if (withPlace) return `${withPlace} of ${all.length} photos said where they were taken`;
  return withNotes ? `${withNotes} of ${all.length} photos had notes, none with a place` : `There was nothing to read in these ${all.length} photos`;
}
