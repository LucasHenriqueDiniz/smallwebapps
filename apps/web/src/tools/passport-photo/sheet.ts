/** As many copies as fit on a sheet of paper, with marks to cut by that never touch a photo. All in millimetres. */
export const PAPERS = {
  "4x6": { label: "10 × 15 cm (4 × 6 in)", width: 101.6, height: 152.4 },
  a4: { label: "A4", width: 210, height: 297 },
  letter: { label: "Letter", width: 215.9, height: 279.4 },
} as const;
export type PaperName = keyof typeof PAPERS;

export type Spot = { x: number; y: number; width: number; height: number };
export type Mark = { x1: number; y1: number; x2: number; y2: number };
export type Sheet = { width: number; height: number; photos: Spot[]; marks: Mark[] };

const LONGEST_MARK = 5;
/** Between the end of a mark and the photo it points at. */
const CLEAR = 0.5;

type Fit = { width: number; height: number; across: number; down: number };

/** A small print is nearly all photo; an office printer needs a wider edge. */
const edges = (paperWidth: number) => (paperWidth < 150 ? { margin: 3, gap: 2 } : { margin: 10, gap: 4 });

function fit(width: number, height: number, photo: { width: number; height: number }): Fit {
  const { margin, gap } = edges(Math.min(width, height));
  // Half a hundredth, so that a fit that is exact on paper is not lost to rounding.
  const count = (side: number, size: number) => Math.max(0, Math.floor((side - 2 * margin + gap + 0.005) / (size + gap)));
  return { width, height, across: count(width, photo.width), down: count(height, photo.height) };
}

export function layoutSheet(paper: PaperName, photo: { width: number; height: number }): Sheet {
  const { width, height } = PAPERS[paper];
  const [upright, sideways] = [fit(width, height, photo), fit(height, width, photo)];
  const best = sideways.across * sideways.down > upright.across * upright.down ? sideways : upright;
  const { margin, gap } = edges(width);
  const { across, down } = best;
  const left = (best.width - across * photo.width - (across - 1) * gap) / 2;
  const top = (best.height - down * photo.height - (down - 1) * gap) / 2;
  const columns = Array.from({ length: across }, (_, i) => left + i * (photo.width + gap));
  const rows = Array.from({ length: down }, (_, i) => top + i * (photo.height + gap));
  const photos = rows.flatMap((y) => columns.map((x) => ({ x, y, width: photo.width, height: photo.height })));
  const marks = photos.length ? marksFor(best, columns.flatMap((x) => [x, x + photo.width]), rows.flatMap((y) => [y, y + photo.height]), margin) : [];
  return { width: best.width, height: best.height, photos, marks };
}

/** Short lines in the edge of the paper, in line with every side of every photo. */
function marksFor({ width, height }: Fit, xs: number[], ys: number[], margin: number): Mark[] {
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const length = Math.min(LONGEST_MARK, margin - CLEAR);
  return [
    ...xs.flatMap((x) => [{ x1: x, x2: x, y1: top - CLEAR - length, y2: top - CLEAR }, { x1: x, x2: x, y1: bottom + CLEAR, y2: Math.min(height, bottom + CLEAR + length) }]),
    ...ys.flatMap((y) => [{ y1: y, y2: y, x1: left - CLEAR - length, x2: left - CLEAR }, { y1: y, y2: y, x1: right + CLEAR, x2: Math.min(width, right + CLEAR + length) }]),
  ];
}
