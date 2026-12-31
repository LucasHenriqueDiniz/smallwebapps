/** The four corners of a sheet, top left first and then clockwise, as they stand on the photo. */
export type Point = { x: number; y: number };
export type Quad = [Point, Point, Point, Point];

export const INSET = 0.08;

/** Where the corners start when the sheet was not found: a little inside the photo. In shares of it. */
export const insetQuad = (inset = INSET): Quad => [{ x: inset, y: inset }, { x: 1 - inset, y: inset }, { x: 1 - inset, y: 1 - inset }, { x: inset, y: 1 - inset }];

export const scaled = (quad: Quad, width: number, height: number) => quad.map(({ x, y }) => ({ x: x * width, y: y * height })) as Quad;

/** Every turn at a corner goes the same way, clockwise on the screen. */
export function isConvex(quad: Quad): boolean {
  return quad.every((a, i) => {
    const [b, c] = [quad[(i + 1) % 4], quad[(i + 2) % 4]];
    return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 1e-9;
  });
}

/** The area inside, positive for a quad that goes clockwise on the screen. */
export const areaOf = (quad: Quad) => quad.reduce((sum, a, i) => sum + (a.x * quad[(i + 1) % 4].y - quad[(i + 1) % 4].x * a.y), 0) / 2;

/** The same corners with the sheet turned by this many quarters clockwise: another corner becomes the top left. */
export function turned(quad: Quad, quarters: number): Quad {
  const first = (4 - (((quarters % 4) + 4) % 4)) % 4;
  return [0, 1, 2, 3].map((i) => quad[(first + i) % 4]) as Quad;
}

export const sideLengths = (quad: Quad) => quad.map((a, i) => Math.hypot(quad[(i + 1) % 4].x - a.x, quad[(i + 1) % 4].y - a.y)) as [top: number, right: number, bottom: number, left: number];
