/** The piece somebody is keeping: two marks on a recording, never closer than a tenth of a second. */

export type Piece = { start: number; end: number };
export type Edge = keyof Piece;

export const SHORTEST = 0.1;
/** Longer than this, a finger cannot hit a moment on the whole strip. */
export const NEEDS_CLOSE_UP = 120;
export const CLOSE_UP = 10;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

/** A handle being moved stops at the other one. */
export function moveEdge(piece: Piece, edge: Edge, value: number, seconds: number): Piece {
  return edge === "start"
    ? { ...piece, start: clamp(value, 0, piece.end - SHORTEST) }
    : { ...piece, end: clamp(value, piece.start + SHORTEST, seconds) };
}

/** A time written down, or taken from the player, is meant: when it passes the other mark, that one goes to the far end. */
export function placeEdge(piece: Piece, edge: Edge, value: number, seconds: number): Piece {
  if (edge === "start") {
    const start = clamp(value, 0, seconds - SHORTEST);
    return { start, end: piece.end - start < SHORTEST ? seconds : piece.end };
  }
  const end = clamp(value, SHORTEST, seconds);
  return { start: end - piece.start < SHORTEST ? 0 : piece.start, end };
}

/** The ten seconds around a mark, kept inside the recording. */
export function closeUpAround(mark: number, seconds: number): { from: number; to: number } {
  const from = clamp(mark - CLOSE_UP / 2, 0, seconds - CLOSE_UP);
  return { from, to: Math.min(seconds, from + CLOSE_UP) };
}
