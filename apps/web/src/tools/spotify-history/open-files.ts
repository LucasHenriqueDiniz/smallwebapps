/** Hands the files to a worker of their own, which is let go when it has answered. */
import { LOAD_FAILED } from "@/lib/load-failed";
import type { Opened } from "./read-files";
import type { Reply } from "./read.worker";

export type Opening = {
  /** A string says why there is no report. */
  result: Promise<Opened | string>;
  /** Lets go of the worker. The result then never arrives. */
  stop: () => void;
};

export function openFiles(files: File[], onShare: (share: number) => void): Opening {
  const worker = new Worker(new URL("./read.worker.ts", import.meta.url), { type: "module" });
  const result = new Promise<Opened | string>((resolve) => {
    const answer = (value: Opened | string) => {
      worker.terminate();
      resolve(value);
    };
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if ("share" in data) onShare(data.share);
      else answer("failed" in data ? data.failed : data.opened);
    };
    worker.onerror = () => answer(LOAD_FAILED);
    worker.postMessage(files);
  });
  return { result, stop: () => worker.terminate() };
}
