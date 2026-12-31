import { describe, expect, it } from "vitest";
import { LOAD_FAILED } from "@/lib/load-failed";
import { saveProblem } from "./save";

describe("a file that could not be written", () => {
  it.each(["Failed to fetch dynamically imported module: /assets/pdf-lib.js", "error loading dynamically imported module: /assets/pdf-lib.js", "Importing a module script failed."])(
    "blames the connection, not the photo, for: %s",
    (message) => expect(saveProblem(new TypeError(message))).toBe(LOAD_FAILED),
  );

  it("asks for a smaller photo for anything else", () => {
    expect(saveProblem(new RangeError("Array buffer allocation failed"))).toContain("smaller photo");
    expect(saveProblem(new TypeError("x is not a function"))).toContain("smaller photo");
  });
});
