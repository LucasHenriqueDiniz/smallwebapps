import { describe, expect, it } from "vitest";
import { queueOf } from "./queue";

const tick = () => new Promise((resolve) => setTimeout(resolve));

describe("the queue", () => {
  it("runs no more than asked, drops one that was called off, and goes on after a failure", async () => {
    const add = queueOf(2);
    const started: number[] = [];
    const ends: (() => void)[] = [];
    const task = (n: number) => () => new Promise<void>((resolve, reject) => {
      started.push(n);
      ends.push(n === 1 ? () => reject(new Error("bad page")) : resolve);
    });
    const offs = [1, 2, 3, 4].map((n) => add(task(n)));
    expect(started).toEqual([1, 2]);
    offs[2]();
    ends[0]();
    await tick();
    expect(started).toEqual([1, 2, 4]);
  });
});
