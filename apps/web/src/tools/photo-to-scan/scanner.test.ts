import { afterEach, expect, it, vi } from "vitest";
import { isLoadFailure } from "@/lib/load-failed";
import { findSheet, stopScanner } from "./scanner";

class Silent {
  static last: Silent;
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  constructor() { Silent.last = this; }
  postMessage() {}
  terminate() {}
}
afterEach(() => vi.unstubAllGlobals());
const grey = () => ({ data: new Uint8ClampedArray(4), width: 2, height: 2 });

it("says a worker that never arrived is a failure to load", async () => {
  vi.stubGlobal("Worker", Silent);
  const asked = findSheet(grey()).catch((reason) => reason);
  Silent.last.onerror!();
  expect(isLoadFailure(await asked)).toBe(true);
});

it("does not say so when the tool stopped it", async () => {
  vi.stubGlobal("Worker", Silent);
  const asked = findSheet(grey()).catch((reason) => reason);
  stopScanner();
  expect(isLoadFailure(await asked)).toBe(false);
});
