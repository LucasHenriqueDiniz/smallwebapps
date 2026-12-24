/// <reference lib="webworker" />
/** qpdf works without stopping to breathe, so it does it here, where it cannot freeze the page. */
import createQpdf from "@neslinesli93/qpdf-wasm";
import wasmUrl from "@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url";
import { unlock, unlockedBytes, waysToSay, type Unlocked } from "./unlock";

export type Request = { id: number; file: Blob; password: string };
export type Reply = { id: number; result: Unlocked } | { id: number; failed: true };

const FOLDER = "/in";
const NAME = "file.pdf";
const page = self as unknown as DedicatedWorkerGlobalScope;

// Taken over before qpdf starts, because it keeps the one it finds.
let complaints: string[] = [];
console.error = (line: unknown) => void complaints.push(String(line));

async function run(file: Blob, password: string): Promise<Unlocked> {
  let result: Unlocked = { state: "locked" };
  for (const way of waysToSay(password)) {
    result = await tryOnce(file, way);
    if (result.state !== "locked") break;
  }
  return result;
}

async function tryOnce(file: Blob, password: readonly string[]): Promise<Unlocked> {
  complaints = [];
  const qpdf = await createQpdf({ locateFile: () => wasmUrl });
  qpdf.FS.mkdir(FOLDER);
  // Read from the disk as qpdf asks for it, so a large file is never copied whole.
  qpdf.FS.mount(qpdf.WORKERFS, { blobs: [{ name: NAME, data: file }] }, FOLDER);
  const state = unlock(qpdf, `${FOLDER}/${NAME}`, password, complaints);
  return state === "open" ? { state, bytes: unlockedBytes(qpdf) } : { state };
}

page.onmessage = async ({ data: { id, file, password } }: MessageEvent<Request>) => {
  try {
    const result = await run(file, password);
    page.postMessage({ id, result } satisfies Reply, result.state === "open" ? [result.bytes.buffer as ArrayBuffer] : []);
  } catch {
    page.postMessage({ id, failed: true } satisfies Reply);
  }
};
