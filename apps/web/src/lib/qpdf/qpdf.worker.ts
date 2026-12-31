/// <reference lib="webworker" />
/** qpdf works without stopping to breathe, so it does it here, where it cannot freeze the page. */
import createQpdf from "@neslinesli93/qpdf-wasm";
import wasmUrl from "@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url";
import { FOLDER, INPUT, run } from "./run";
import { unlock, unlockedBytes, waysToSay, type Unlocked } from "./unlock";

/** Take the password off one file, or run a command on several. */
export type Request = { id: number } & ({ file: Blob; password: string } | { files: Blob[]; args: string[] });
export type Reply = { id: number; result: Unlocked | Uint8Array | null } | { id: number; failed: true };

const page = self as unknown as DedicatedWorkerGlobalScope;

// Taken over before qpdf starts, because it keeps the one it finds.
let complaints: string[] = [];
console.error = (line: unknown) => void complaints.push(String(line));

/** A new qpdf that sees these files as `INPUT(0)`, `INPUT(1)` and so on. */
async function qpdfWith(files: readonly Blob[]) {
  complaints = [];
  const qpdf = await createQpdf({ locateFile: () => wasmUrl });
  qpdf.FS.mkdir(FOLDER);
  // Read from the disk as qpdf asks for it, so a large file is never copied whole.
  qpdf.FS.mount(qpdf.WORKERFS, { blobs: files.map((data, i) => ({ name: INPUT(i).slice(FOLDER.length + 1), data })) }, FOLDER);
  return qpdf;
}

async function unlockFile(file: Blob, password: string): Promise<Unlocked> {
  let result: Unlocked = { state: "locked" };
  for (const way of waysToSay(password)) {
    result = await tryOnce(file, way);
    if (result.state !== "locked") break;
  }
  return result;
}

async function tryOnce(file: Blob, password: readonly string[]): Promise<Unlocked> {
  const qpdf = await qpdfWith([file]);
  const state = unlock(qpdf, INPUT(0), password, complaints);
  return state === "open" ? { state, bytes: unlockedBytes(qpdf) } : { state };
}

page.onmessage = async ({ data }: MessageEvent<Request>) => {
  const { id } = data;
  try {
    const result = "args" in data ? run(await qpdfWith(data.files), data.args) : await unlockFile(data.file, data.password);
    const bytes = result instanceof Uint8Array ? result : result?.state === "open" ? result.bytes : null;
    page.postMessage({ id, result } satisfies Reply, bytes ? [bytes.buffer as ArrayBuffer] : []);
  } catch {
    page.postMessage({ id, failed: true } satisfies Reply);
  }
};
