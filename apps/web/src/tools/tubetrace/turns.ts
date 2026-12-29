/**
 * Long work in short turns. A history of years takes a slow phone seconds to
 * read; between turns the page answers, the ant takes a step and the visitor
 * sees how far it is.
 */
const TURN_MS = 24;
const PIECE = 500;

export type OnProgress = (share: number) => void;

/** Gives the browser a turn. A message, not a timer: timers slow down to one a second in a background tab. */
const rest = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => { port1.close(); resolve(); };
    port2.postMessage(null);
  });

export const piecesOf = <T,>(items: readonly T[]): T[][] =>
  Array.from({ length: Math.ceil(items.length / PIECE) }, (_, i) => items.slice(i * PIECE, (i + 1) * PIECE));

/** Does the work on each piece in order. `onProgress` hears the share done so far, from 0 to 1. */
export async function inTurns<T>(pieces: readonly T[], work: (piece: T) => void, onProgress: OnProgress) {
  let restAt = performance.now() + TURN_MS;
  for (const [index, piece] of pieces.entries()) {
    work(piece);
    if (performance.now() < restAt) continue;
    onProgress((index + 1) / pieces.length);
    await rest();
    restAt = performance.now() + TURN_MS;
  }
}
