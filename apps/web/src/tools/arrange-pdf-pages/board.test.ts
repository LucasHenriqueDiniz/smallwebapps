import { describe, expect, it } from "vitest";
import { added, cancelled, carried, changed, dropped, EMPTY_BOARD, isCarrying, picked, shown, undone } from "./board";
import { moved, without, type Sheet } from "./pages";

const sheet = (id: number): Sheet => ({ id, source: 0, page: id, turn: 0 });
const ids = (list: readonly Sheet[]) => list.map(({ id }) => id);
const three = added(EMPTY_BOARD, [sheet(1), sheet(2), sheet(3)]);
const holding = carried(picked(three, new Set([1])), (list) => moved(list, new Set([1]), 2));

describe("while a page is carried", () => {
  it("shows where it would land and changes nothing yet", () => {
    expect([ids(shown(holding)), ids(holding.history.now), isCarrying(holding)]).toEqual([[2, 3, 1], [1, 2, 3], true]);
  });

  it("refuses every other change, and undo", () => {
    expect(changed(holding, without(shown(holding), new Set([2])))).toBe(holding);
    expect(undone(holding)).toBe(holding);
  });

  it("keeps the pages of a file that finishes opening, put down or given up", () => {
    const fuller = added(holding, [sheet(4)]);
    expect(ids(shown(fuller))).toEqual([2, 3, 1, 4]);
    expect(ids(shown(dropped(fuller)))).toEqual([2, 3, 1, 4]);
    expect(ids(shown(cancelled(fuller)))).toEqual([1, 2, 3, 4]);
  });

  it("is one step to undo once put down, and none when given up", () => {
    const down = dropped(holding);
    expect([ids(shown(down)), isCarrying(down), ids(shown(undone(down)))]).toEqual([[2, 3, 1], false, [1, 2, 3]]);
    expect(cancelled(holding).history).toBe(three.history);
  });

  it("does not move when nothing is carried", () => {
    expect(carried(three, () => [])).toBe(three);
  });
});
