import { describe, expect, it } from "vitest";
import { actionOf } from "./keys";

const press = (key: string, held: Partial<Record<"altKey" | "shiftKey" | "metaKey" | "ctrlKey", boolean>> = {}, isCarrying = false) =>
  actionOf({ key, altKey: false, shiftKey: false, metaKey: false, ctrlKey: false, ...held }, isCarrying, 4);

describe("keys on a page", () => {
  it("move the focus, or the page with Alt or once it is picked up", () => {
    expect([press("ArrowRight"), press("ArrowUp"), press("ArrowDown", { altKey: true }), press("ArrowLeft", {}, true)])
      .toEqual([{ do: "focus", by: 1 }, { do: "focus", by: -4 }, { do: "carry", by: 4 }, { do: "carry", by: -1 }]);
  });

  it("pick up, put down, cancel, select, turn, delete and undo", () => {
    expect([press(" "), press(" ", {}, true), press("Enter", {}, true), press("Escape", {}, true), press("Enter"), press("Enter", { shiftKey: true }), press("r"), press("Delete"), press("z", { metaKey: true })].map((action) => action?.do))
      .toEqual(["pick", "drop", "drop", "cancel", "select", "range", "turn", "delete", "undo"]);
  });

  it("leave the browser its own", () => {
    expect([press("r", { metaKey: true }), press("Escape"), press("Tab")]).toEqual([null, null, null]);
  });
});
