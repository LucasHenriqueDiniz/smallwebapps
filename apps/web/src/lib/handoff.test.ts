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

test("carries every file dropped on the home page to the tool, and lets go of them when the page goes", async () => {
  vi.stubGlobal("indexedDB", storage());
  const page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  const names = ["Streaming_History_Audio_2023_0.json", "Streaming_History_Audio_2024_1.json"];
  expect(await leaveFiles(names.map((name) => new File(["[]"], name)))).toBe(true);
  expect((await takeFiles()).map((file) => file.name)).toEqual(names);
  page.dispatchEvent(new Event("pagehide"));
  await vi.waitFor(async () => expect(await takeFiles()).toEqual([]));
});

test("still holds them while the tool reads, since Safari loses a file whose entry is gone", async () => {
  vi.stubGlobal("indexedDB", storage());
  vi.stubGlobal("addEventListener", () => {});
  await leaveFiles([new File(["[]"], "a.vcf")]);
  await takeFiles();
  expect(await takeFiles()).toHaveLength(1);
});
