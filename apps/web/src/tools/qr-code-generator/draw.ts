/** Draws a code as an SVG. The PNG is made from the same drawing, so both look alike. */
export type Shape = "squares" | "rounded" | "dots";
export type Style = { shape: Shape; ink: string; paper: string; hasLogo: boolean };
/** Which squares of the code are dark. */
export type Matrix = { size: number; isDark: (row: number, column: number) => boolean };

/** Empty squares around the code. Readers need them to find where it begins. */
export const QUIET = 4;
/** Side of the hole for a logo, as a share of the code. The code is written to survive losing this much. */
const LOGO_SHARE = 0.24;
/** Side of the large marks in three corners, and of the small ones spread over the code. Readers steer by both. */
const [FINDER, ALIGNMENT] = [7, 5];

/** An odd number of squares, so the hole is in the very middle. */
export const logoSide = (size: number) => Math.floor((size * LOGO_SHARE) / 2) * 2 + 1;

const r = (value: number) => Number(value.toFixed(3));
const box = (x: number, y: number, side: number, radius: number) =>
  `M${r(x + radius)} ${r(y)}h${r(side - 2 * radius)}a${radius} ${radius} 0 0 1 ${radius} ${radius}v${r(side - 2 * radius)}a${radius} ${radius} 0 0 1 -${radius} ${radius}h-${r(side - 2 * radius)}a${radius} ${radius} 0 0 1 -${radius} -${radius}v-${r(side - 2 * radius)}a${radius} ${radius} 0 0 1 ${radius} -${radius}z`;
const dot = (x: number, y: number) => `M${r(x + 0.06)} ${r(y + 0.5)}a.44 .44 0 1 0 .88 0a.44 .44 0 1 0 -.88 0z`;

/** A square with a corner rounded wherever nothing touches it, so neighbours melt into one shape. */
function melted(x: number, y: number, up: boolean, right: boolean, down: boolean, left: boolean): string {
  const corner = (isFree: boolean, curve: string, straight: string) => (isFree ? curve : straight);
  return [
    `M${x} ${y + 0.5}`,
    corner(!up && !left, `a.5 .5 0 0 1 .5 -.5`, `v-.5h.5`),
    corner(!up && !right, `a.5 .5 0 0 1 .5 .5`, `h.5v.5`),
    corner(!down && !right, `a.5 .5 0 0 1 -.5 .5`, `v.5h-.5`),
    corner(!down && !left, `a.5 .5 0 0 1 -.5 -.5`, `h-.5v-.5`),
    "z",
  ].join("");
}

/** First row or column of each small mark. The smallest code has none, and the standard spaces the others out evenly. */
function alignmentStarts(size: number): number[] {
  const version = (size - 17) / 4;
  if (version < 2) return [];
  const count = Math.floor(version / 7) + 2;
  const step = size === 145 ? 26 : Math.ceil((size - 13) / (2 * count - 2)) * 2;
  return [4, ...Array.from({ length: count - 1 }, (_, i) => size - 9 - step * (count - 2 - i))];
}

/** The marks as whole shapes: where each begins, and its side. In dots they come apart, and readers lose the code. */
function marksOf(size: number): { row: number; column: number; side: number }[] {
  const far = size - FINDER;
  const finders = [[0, 0], [0, far], [far, 0]].map(([row, column]) => ({ row, column, side: FINDER }));
  const starts = alignmentStarts(size);
  const isInCorner = (row: number, column: number) => (row < FINDER && (column < FINDER || column >= far - 2)) || (row >= far - 2 && column < FINDER);
  const alignments = starts.flatMap((row) => starts.map((column) => ({ row, column, side: ALIGNMENT }))).filter(({ row, column }) => !isInCorner(row, column));
  return [...finders, ...alignments];
}

export function drawCode({ size, isDark }: Matrix, { shape, ink, paper, hasLogo }: Style): string {
  const side = logoSide(size);
  const [holeStart, holeEnd] = [(size - side) / 2, (size + side) / 2];
  const isInHole = (row: number, column: number) => hasLogo && row >= holeStart && row < holeEnd && column >= holeStart && column < holeEnd;
  const touchesHole = ({ row, column, side: length }: { row: number; column: number; side: number }) => hasLogo && row + length > holeStart && row < holeEnd && column + length > holeStart && column < holeEnd;
  const marks = shape === "squares" ? [] : marksOf(size).filter((mark) => !touchesHole(mark));
  const isInMark = (row: number, column: number) => marks.some((mark) => row >= mark.row && row < mark.row + mark.side && column >= mark.column && column < mark.column + mark.side);
  const isDrawn = (row: number, column: number) =>
    row >= 0 && column >= 0 && row < size && column < size && isDark(row, column) && !isInHole(row, column) && !isInMark(row, column);

  const parts: string[] = [];
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      if (!isDrawn(row, column)) continue;
      const [x, y] = [column + QUIET, row + QUIET];
      if (shape === "dots") parts.push(dot(x, y));
      else if (shape === "rounded") parts.push(melted(x, y, isDrawn(row - 1, column), isDrawn(row, column + 1), isDrawn(row + 1, column), isDrawn(row, column - 1)));
      else {
        // A whole run as one bar: no hairlines between squares, and a smaller file.
        const start = column;
        while (isDrawn(row, column + 1)) column++;
        parts.push(`M${x} ${y}h${column - start + 1}v1h-${column - start + 1}z`);
      }
    }
  }
  for (const { row, column, side: length } of marks) {
    const [x, y] = [column + QUIET, row + QUIET];
    const isLarge = length === FINDER;
    parts.push(box(x, y, length, isLarge ? 2 : 1.4), box(x + 1, y + 1, length - 2, isLarge ? 1.2 : 0.7), box(x + 2, y + 2, length - 4, isLarge ? 0.9 : 0.5));
  }
  const whole = size + QUIET * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${whole} ${whole}"><rect width="${whole}" height="${whole}" fill="${paper}"/><path fill="${ink}" fill-rule="evenodd"${shape === "squares" ? ' shape-rendering="crispEdges"' : ""} d="${parts.join("")}"/></svg>`;
}

/** Where the logo goes, in squares of the drawing. A little air keeps it off the code. */
export function logoPlace(size: number) {
  const air = 0.6;
  return { at: (size - logoSide(size)) / 2 + QUIET + air, side: logoSide(size) - air * 2 };
}

/** The same drawing with a picture in the hole, for the SVG file. */
export function withLogo(svg: string, size: number, picture: string): string {
  const { at, side } = logoPlace(size);
  return svg.replace("</svg>", `<image href="${picture}" x="${at}" y="${at}" width="${side}" height="${side}" preserveAspectRatio="xMidYMid meet"/></svg>`);
}

function lightness(color: string): number {
  const [red, green, blue] = [1, 3, 5].map((at) => {
    const value = parseInt(color.slice(at, at + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

const ENOUGH_CONTRAST = 4;

/** Empty when the colours are fine. */
export function colorProblem(ink: string, paper: string): string {
  const [dark, light] = [lightness(ink), lightness(paper)];
  if (dark > light) return "The code is lighter than its background. Many phones do not read that. Swap the two colors.";
  return (light + 0.05) / (dark + 0.05) < ENOUGH_CONTRAST ? "The two colors are too close. Make the code darker or the background lighter." : "";
}
