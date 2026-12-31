/// <reference lib="webworker" />
/** libheif works without stopping to breathe, so it does it here, where it cannot freeze the page. */
import glueUrl from "libheif-js/libheif-wasm/libheif.js?url";
import wasmUrl from "libheif-js/libheif-wasm/libheif.wasm?url";
import { photoDecoder, type Libheif, type Pixels } from "./decode";

export type Request = { id: number; bytes: Uint8Array };
export type Reply = { id: number } & ({ pixels: Pixels } | { failed: "load" | "file" });

type Build = (settings: { wasmBinary: ArrayBuffer }) => Libheif;

const page = self as unknown as DedicatedWorkerGlobalScope;

/**
 * The library is shipped as its makers wrote it, under the LGPL. Its last line
 * hands itself to an AMD loader, so it is given one, and no copy of it is made.
 */
async function load(): Promise<(bytes: Uint8Array) => Promise<Pixels>> {
  let build: Build | undefined;
  const define = (_: unknown, make: () => Build) => void (build = make());
  Object.assign(self, { define: Object.assign(define, { amd: true }) });
  await import(/* @vite-ignore */ glueUrl);
  const wasm = await fetch(wasmUrl);
  if (!build || !wasm.ok) throw new Error("libheif did not arrive");
  return photoDecoder(build({ wasmBinary: await wasm.arrayBuffer() }));
}

let decoder: ReturnType<typeof load> | null = null;
let asked = 0;

// The library draws inside a timer, where what it throws reaches nobody.
page.addEventListener("unhandledrejection", () => page.postMessage({ id: asked, failed: "file" } satisfies Reply));

page.onmessage = async ({ data: { id, bytes } }: MessageEvent<Request>) => {
  asked = id;
  const decode = await (decoder ??= load()).catch(() => null);
  if (!decode) return page.postMessage({ id, failed: "load" } satisfies Reply);
  try {
    const pixels = await decode(bytes);
    page.postMessage({ id, pixels } satisfies Reply, [pixels.data.buffer as ArrayBuffer]);
  } catch {
    page.postMessage({ id, failed: "file" } satisfies Reply);
  }
};
