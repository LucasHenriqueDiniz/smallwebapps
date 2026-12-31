/**
 * Carries the files from the home page to the tool that opens them, on the device.
 *
 * A page change drops the File the visitor picked, and there is no server to
 * hold it, so it waits in this site's IndexedDB for the seconds between the two
 * pages. `takeFile` deletes it as it reads it. A file nobody collected is never
 * opened by surprise: the next page that knows about the handoff, the home page
 * or a tool that takes files, throws it away. The privacy policy says so.
 */
const DATABASE = "swa-handoff";
const STORE = "file";
const KEY = "next";
const MAX_WAIT_MS = 2 * 60 * 1000;

/** The fragment a tool page gets when a file is waiting for it. */
export const HANDOFF_HASH = "#file";

type Waiting = { files: File[]; since: number };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(run: (store: IDBObjectStore) => IDBRequest<T>, { staysOpen = false } = {}): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readwrite");
      const request = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    if (!staysOpen) database.close();
  }
}

/** False when the browser will not keep it, so the caller can send the visitor on without it. */
export async function leaveFiles(files: File[]): Promise<boolean> {
  try {
    await withStore((store) => store.put({ files, since: Date.now() } satisfies Waiting, KEY));
    return true;
  } catch {
    return false;
  }
}

export async function takeFiles(): Promise<File[]> {
  try {
    // Left open until the page goes: once its entry is deleted and the database closed,
    // Firefox can no longer read the file it just handed over.
    const waiting = await withStore<Waiting | undefined>((store) => store.get(KEY), { staysOpen: true });
    await withStore((store) => store.delete(KEY), { staysOpen: true });
    // An entry left by the page as it was before has no list.
    return waiting && isFresh(waiting.since, Date.now()) ? (waiting.files ?? []) : [];
  } catch {
    return [];
  }
}

/** Deletes a file that waited too long. One that is on its way, from another tab perhaps, stays. */
export async function dropForgotten(): Promise<void> {
  try {
    const waiting = await withStore<Waiting | undefined>((store) => store.get(KEY));
    if (waiting && !isFresh(waiting.since, Date.now())) await withStore((store) => store.delete(KEY));
  } catch {
    // No storage, so nothing was left in it.
  }
}

export const isFresh = (since: number, now: number) => now - since < MAX_WAIT_MS;
