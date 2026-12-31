import { afterEach, expect, test, vi } from "vitest";
import { leaveFiles, takeFiles } from "./handoff";

/** Only what the handoff asks of IndexedDB: one store, and answers that arrive later. */
function storage() {
  const kept = new Map<unknown, unknown>();
  const later = (run: () => void) => void setTimeout(run);
  const store = {
    put: (value: unknown, key: unknown) => ({ result: kept.set(key, value) }),
    get: (key: unknown) => ({ result: kept.get(key) }),
    delete: (key: unknown) => ({ result: kept.delete(key) }),
  };
  const database = {
    close: () => {},
    transaction: () => {
      const transaction: { oncomplete?: () => void; objectStore: () => typeof store } = { objectStore: () => store };
      later(() => transaction.oncomplete?.());
      return transaction;
    },
  };
  return {
    open: () => {
      const request: { result: typeof database; onsuccess?: () => void } = { result: database };
      later(() => request.onsuccess?.());
      return request;
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

test("carries every file dropped on the home page to the tool, once", async () => {
  vi.stubGlobal("indexedDB", storage());
  const names = ["Streaming_History_Audio_2023_0.json", "Streaming_History_Audio_2024_1.json"];
  expect(await leaveFiles(names.map((name) => new File(["[]"], name)))).toBe(true);
  expect((await takeFiles()).map((file) => file.name)).toEqual(names);
  expect(await takeFiles()).toEqual([]);
});
