import { expect, it } from "vitest";
import { inTurn } from "./turns";

it("runs one batch after the other, in the order dropped, even when the first is slow or fails", async () => {
  const run = inTurn();
  const done: string[] = [];
  const slow = run(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); done.push("first"); throw new Error("no"); });
  const fast = run(async () => { done.push("second"); });
  await expect(slow).rejects.toThrow("no");
  await fast;
  expect(done).toEqual(["first", "second"]);
});
