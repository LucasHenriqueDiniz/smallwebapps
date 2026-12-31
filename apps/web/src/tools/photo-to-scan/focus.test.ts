import { describe, expect, it } from "vitest";
import { focusAfter } from "./focus";

describe("where the keyboard goes in the strip", () => {
  it("stays with the page that moved, on the same arrow", () => expect(focusAfter("later", 0, 3)).toEqual({ index: 1, button: "later" }));
  it("takes the other arrow once the page is at the end", () => expect(focusAfter("later", 1, 3)).toEqual({ index: 2, button: "earlier" }));
  it("takes the other arrow once the page is at the start", () => expect(focusAfter("earlier", 1, 3)).toEqual({ index: 0, button: "later" }));
  it("goes to the page that took the place of a deleted one", () => expect(focusAfter("delete", 0, 3)).toEqual({ index: 0, button: "delete" }));
  it("goes to the one before when the last was deleted", () => expect(focusAfter("delete", 2, 3)).toEqual({ index: 1, button: "delete" }));
  it("leaves the strip with the only page", () => expect(focusAfter("delete", 0, 1)).toBeNull());
});
