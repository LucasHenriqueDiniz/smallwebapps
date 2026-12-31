/** Talks to the worker: one is started when first needed, and answers in the order asked. */
import type { Look } from "./clean";
import type { Grey } from "./edges";
import type { Found } from "./find-corners";
import type { Quad } from "./quad";
import type { Job } from "./scan.worker";
import type { Pixels } from "./warp";

type Waiting = { resolve: (result: never) => void; reject: (reason: Error) => void };

const waiting = new Map<number, Waiting>();
let worker: Worker | null = null;
let lastId = 0;

/** Ends the worker and turns down whatever it still owed. */
export function stopScanner() {
  worker?.terminate();
  worker = null;
  waiting.forEach(({ reject }) => reject(new Error("The worker stopped")));
  waiting.clear();
}

function start(): Worker {
  const helper = new Worker(new URL("./scan.worker.ts", import.meta.url), { type: "module" });
  helper.onmessage = ({ data }) => {
    const asked = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.failure) asked?.reject(new Error(data.failure));
    else asked?.resolve(data.result as never);
  };
  helper.onerror = stopScanner;
  return helper;
}

function ask<Result>(job: Job, transfer: Transferable[]): Promise<Result> {
  const id = ++lastId;
  return new Promise<Result>((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    (worker ??= start()).postMessage({ id, job }, transfer);
  });
}

export const findSheet = (grey: Grey) => ask<Found>({ kind: "find", grey }, [grey.data.buffer as ArrayBuffer]);

/** `photo` is handed over, and cannot be read again by whoever sent it. */
export const flatten = (photo: Pixels, quad: Quad, width: number, height: number, look: Look) =>
  ask<Pixels>({ kind: "flatten", photo, quad, width, height, look }, [photo.data.buffer]);
