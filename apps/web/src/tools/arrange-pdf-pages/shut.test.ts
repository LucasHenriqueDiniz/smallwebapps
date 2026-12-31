import { describe, expect, it } from "vitest";
import { shutFiles } from "./shut";

const file = (name: string) => new File([], name);

describe("files waiting for a password", () => {
  it("do not let back in one that was left out while its password was checked", () => {
    const shut = shutFiles();
    const [first, second] = [file("a.pdf"), file("b.pdf")];
    shut.add([first, second]);
    shut.leaveOut();
    expect(shut.open(first)).toBe(false);
    expect(shut.all()).toEqual([second]);
    expect([shut.open(second), shut.open(second), shut.all()]).toEqual([true, false, []]);
  });
});
