/// <reference lib="webworker" />
/** Reading years of listening holds a processor for seconds, so it happens here and the page stays awake. */
import { ZipError } from "../../lib/zip-file";
import { buffersOf } from "./history";
import { NoHistory, readFiles, type Opened } from "./read-files";

export type Reply = { share: number } | { opened: Opened } | { failed: string };

const page = self as unknown as DedicatedWorkerGlobalScope;
const say = (reply: Reply, transfer: ArrayBuffer[] = []) => page.postMessage(reply, transfer);

function whyNot(error: unknown): string {
  if (error instanceof NoHistory) return error.message;
  if (error instanceof ZipError) return "This zip is incomplete or locked with a password. Download your data from Spotify again.";
  return "These files could not be read. Try the zip just as Spotify sent it.";
}

page.onmessage = async ({ data }: MessageEvent<File[]>) => {
  try {
    const opened = await readFiles(data, (share) => say({ share }));
    say({ opened }, buffersOf(opened.history));
  } catch (error) {
    say({ failed: whyNot(error) });
  }
};
