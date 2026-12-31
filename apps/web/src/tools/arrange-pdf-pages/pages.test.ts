import { describe, expect, it } from "vitest";
import { between, change, counted, EMPTY, moved, only, ordinal, stepped, turned, undo, without, type Sheet } from "./pages";

const list: Sheet[] = [1, 2, 3, 4, 5].map((id) => ({ id, source: 0, page: id, turn: 0 }));
const order = (sheets: Sheet[]) => sheets.map(({ id }) => id);
const set = (...ids: number[]) => new Set(ids);

describe("moving", () => {
  it("puts one page at a place, and keeps inside the ends", () => {
    expect([order(moved(list, set(4), 0)), order(moved(list, set(1), 2)), order(moved(list, set(2), 99)), order(moved(list, set(2), -3))])
      .toEqual([[4, 1, 2, 3, 5], [2, 3, 1, 4, 5], [1, 3, 4, 5, 2], [2, 1, 3, 4, 5]]);
  });

  it("takes several together, in the order they were", () => {
    expect(order(moved(list, set(5, 2), 1))).toEqual([1, 2, 5, 3, 4]);
  });

  it("steps one place or a whole row", () => {
    expect([order(stepped(list, set(2), 1)), order(stepped(list, set(2), -1)), order(stepped(list, set(1), 3)), order(stepped(list, set(1), -1)), order(stepped(list, set(2, 4), 1))])
      .toEqual([[1, 3, 2, 4, 5], [2, 1, 3, 4, 5], [2, 3, 4, 1, 5], [1, 2, 3, 4, 5], [1, 3, 2, 4, 5]]);
  });
});

describe("turning and taking out", () => {
  it("turns a quarter more each time, past the full circle", () => {
    const thrice = turned(turned(turned(turned(turned(list, set(1)), set(1)), set(1)), set(1)), set(1));
    expect(thrice[0].turn).toBe(5);
    expect(thrice[1].turn).toBe(0);
  });

  it("removes the chosen ones or keeps nothing else", () => {
    expect([order(without(list, set(2, 4))), order(only(list, set(4, 2)))]).toEqual([[1, 3, 5], [2, 4]]);
  });
});

describe("undo", () => {
  it("goes back several steps and stops at the start", () => {
    const first = change(EMPTY, list);
    const third = change(change(first, without(first.now, set(1))), turned(without(first.now, set(1)), set(2)));
    expect(order(undo(third).now)).toEqual([2, 3, 4, 5]);
    expect(order(undo(undo(third)).now)).toEqual([1, 2, 3, 4, 5]);
    expect(undo(undo(undo(undo(undo(third))))).now).toEqual([]);
  });

  it("has no step for a move that went nowhere", () => {
    const history = change(EMPTY, list);
    expect(change(history, stepped(history.now, set(1), -1)).past).toHaveLength(1);
  });
});

describe("ranges and words", () => {
  it("selects from one page to another, either way round", () => {
    expect([between(list, 2, 4), between(list, 4, 2), between(list, 99, 3)]).toEqual([[2, 3, 4], [2, 3, 4], [3]]);
  });

  it("counts places the way they are said", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 102].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "102nd"]);
    expect([counted(1), counted(3)]).toEqual(["1 page", "3 pages"]);
  });
});
