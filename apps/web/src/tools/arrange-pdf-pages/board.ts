/** The order of the pages: what is settled, and what only shows while something is carried. */
import { change, EMPTY, undo, type History, type Sheet } from "./pages";

/** `draft` is the order while something is carried, before it is put down. */
export type Board = { history: History; draft: Sheet[] | null; carried: ReadonlySet<number> };

export const EMPTY_BOARD: Board = { history: EMPTY, draft: null, carried: new Set() };
export const isCarrying = ({ carried }: Board) => carried.size > 0;
export const shown = ({ draft, history }: Board) => draft ?? history.now;

/** Pages of a file that opens meanwhile join what is being carried around too, or putting it down would lose them. */
export const added = (board: Board, sheets: Sheet[]): Board => ({
  ...board,
  history: change(board.history, [...board.history.now, ...sheets]),
  draft: board.draft && [...board.draft, ...sheets],
});

/** Nothing else happens to the pages while some are in the air. */
export const changed = (board: Board, next: Sheet[]): Board => (isCarrying(board) ? board : { ...board, history: change(board.history, next) });
export const undone = (board: Board): Board => (isCarrying(board) ? board : { ...board, history: undo(board.history) });

export const picked = (board: Board, ids: ReadonlySet<number>): Board => ({ ...board, draft: [...shown(board)], carried: ids });
export const carried = (board: Board, order: (list: Sheet[]) => Sheet[]): Board => (isCarrying(board) ? { ...board, draft: order(shown(board)) } : board);
export const cancelled = ({ history }: Board): Board => ({ history, draft: null, carried: new Set() });
export const dropped = (board: Board): Board => cancelled({ ...board, history: change(board.history, shown(board)) });
