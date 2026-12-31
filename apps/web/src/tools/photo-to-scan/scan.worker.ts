/** The heavy sums, off the page: finding the sheet, and laying it flat and cleaning it. */
import { cleaned, type Look } from "./clean";
import type { Grey } from "./edges";
import { findCorners } from "./find-corners";
import type { Quad } from "./quad";
import { warp, type Pixels } from "./warp";

export type Job =
  | { kind: "find"; grey: Grey }
  | { kind: "flatten"; photo: Pixels; quad: Quad; width: number; height: number; look: Look };

self.onmessage = ({ data: { id, job } }: MessageEvent<{ id: number; job: Job }>) => {
  try {
    if (job.kind === "find") {
      self.postMessage({ id, result: findCorners(job.grey) });
      return;
    }
    const page = cleaned(warp(job.photo, job.quad, job.width, job.height), job.look);
    self.postMessage({ id, result: page }, { transfer: [page.data.buffer] });
  } catch (reason) {
    self.postMessage({ id, failure: String(reason) });
  }
};
