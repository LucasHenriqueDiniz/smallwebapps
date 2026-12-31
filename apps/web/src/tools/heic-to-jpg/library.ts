/** Asking the worker that holds libheif. It is started for the first photo that needs it. */
import type { Pixels } from "./decode";
import type { Reply, Request } from "./heic.worker";

/** The library did not arrive, so the file is not to blame. */
export class NotLoaded extends Error {}

let worker: Worker | null = null;
let lastId = 0;

/** Frees what the library grew into. The next photo starts it again, from the browser's cache. */
export function closeLibrary(): void {
  worker?.terminate();
  worker = null;
}

export function decodeWithLibrary(bytes: Uint8Array): Promise<Pixels> {
  const id = ++lastId;
  const helper = (worker ??= new Worker(new URL("./heic.worker.ts", import.meta.url), { type: "module" }));
  return new Promise((resolve, reject) => {
    const settle = (finish: () => void) => {
      helper.removeEventListener("message", onReply);
      helper.removeEventListener("error", onError);
      finish();
    };
    // Whatever broke it, a new one is clean.
    const giveUp = (error: Error) => settle(() => {
      closeLibrary();
      reject(error);
    });
    const onReply = ({ data }: MessageEvent<Reply>) => {
      if (data.id !== id) return;
      if ("pixels" in data) settle(() => resolve(data.pixels));
      else giveUp(data.failed === "load" ? new NotLoaded() : new Error("Not decoded"));
    };
    const onError = () => giveUp(new NotLoaded());
    helper.addEventListener("message", onReply);
    helper.addEventListener("error", onError);
    helper.postMessage({ id, bytes } satisfies Request);
  });
}
