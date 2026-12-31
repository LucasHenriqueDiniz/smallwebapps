import { holdsText } from "@/lib/find-bytes";
import type { Reply, Request } from "./qpdf.worker";
import type { Unlocked } from "./unlock";

export type { Unlocked } from "./unlock";

let worker: Worker | null = null;
let lastId = 0;

/** Rejects when qpdf itself did not load. What is wrong with the file comes in the answer. */
export const unlockPdf = (file: Blob, password: string) => ask({ file, password }) as Promise<Unlocked>;

/** Runs a qpdf command on these files; see `run.ts` for their names. Rejects when it could not be done. */
export async function runQpdf(files: Blob[], args: string[]): Promise<Uint8Array> {
  const result = (await ask({ files, args })) as Uint8Array | null;
  if (!result) throw new Error("qpdf could not do it");
  return result;
}

type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never;
type Asked = WithoutId<Request>;
type Answer = Extract<Reply, { result: unknown }>["result"];

function ask(request: Asked): Promise<Answer> {
  const id = ++lastId;
  const helper = (worker ??= new Worker(new URL("./qpdf.worker.ts", import.meta.url), { type: "module" }));
  return new Promise((resolve, reject) => {
    const settle = (finish: () => void) => {
      helper.removeEventListener("message", onReply);
      helper.removeEventListener("error", onError);
      finish();
    };
    const giveUp = () => settle(() => {
      helper.terminate();
      if (worker === helper) worker = null;
      reject(new Error("qpdf did not run"));
    });
    const onReply = ({ data }: MessageEvent<Reply>) => {
      if (data.id !== id) return;
      if ("failed" in data) giveUp();
      else settle(() => resolve(data.result));
    };
    const onError = giveUp;
    helper.addEventListener("message", onReply);
    helper.addEventListener("error", onError);
    helper.postMessage({ id, ...request } satisfies Request);
  });
}

/** The mark of a locked file is in plain sight at its end, even when the rest cannot be read. The word alone can be part of a text. */
export const isEncrypted = (bytes: Uint8Array) => holdsText(bytes, "/Encrypt", /^\s*(<<|\d+\s+\d+\s+R)/);

const HEADER_WITHIN = 1024;
export const isPdf = (bytes: Uint8Array) => holdsText(bytes.subarray(0, HEADER_WITHIN), "%PDF-");
