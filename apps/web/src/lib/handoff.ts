/**
 * Carries a file from the home page to the tool that opens it, on the device.
 *
 * A page change drops the File the visitor picked, and there is no server to
 * hold it, so it waits in this site's IndexedDB for the seconds between the two
 * pages. `takeFile` deletes it as it reads it, and a file nobody collected is
 * thrown away on the next visit instead of being opened by surprise.
 */
const DATABASE = "swa-handoff";
const STORE = "file";
const KEY = "next";
const MAX_WAIT_MS = 2 * 60 * 1000;

/** The fragment a tool page gets when a file is waiting for it. */
export const HANDOFF_HASH = "#file";

type Waiting = { file: File; since: number };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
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
    database.close();
  }
}

/** False when the browser will not keep it, so the caller can send the visitor on without it. */
export async function leaveFile(file: File): Promise<boolean> {
  try {
    await withStore((store) => store.put({ file, since: Date.now() } satisfies Waiting, KEY));
    return true;
  } catch {
    return false;
  }
}

export async function takeFile(): Promise<File | null> {
  try {
    const waiting = await withStore<Waiting | undefined>((store) => store.get(KEY));
    await withStore((store) => store.delete(KEY));
    return waiting && isFresh(waiting.since, Date.now()) ? waiting.file : null;
  } catch {
    return null;
  }
}

export const isFresh = (since: number, now: number) => now - since < MAX_WAIT_MS;
