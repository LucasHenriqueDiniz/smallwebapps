/** What has been painted on the page so far, to know when something else is put over it. */
import { around, contains, meets, type Point, type Rect } from "./geometry";

export function painted() {
  const letters: [Point, Point][] = [];
  const unpainted: Point[] = [];
  const pictures: Rect[] = [];

  return {
    letter: (low: Point, high: Point) => void letters.push([low, high]),
    /** A letter written not to be seen, as the words read from a scan are. */
    hiddenLetter: (middle: Point) => void unpainted.push(middle),
    picture: (quad: Point[]) => void pictures.push(around(quad)),
    /** Whether an opaque rectangle put here now would hide part of what is under it. A line or an underline does not. */
    wouldHide: (cover: Rect) =>
      letters.some(([low, high]) => contains(cover, low) && contains(cover, high)) || pictures.some((picture) => meets(cover, picture, -1)),
    /** A letter nobody can see has to lie on a picture that shows the word. */
    hasBareLetters: () => unpainted.some((letter) => !pictures.some((picture) => contains(picture, letter, 1))),
  };
}
