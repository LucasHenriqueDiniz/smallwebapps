/** For a library that is fetched when a tool needs it, and did not arrive. The file is not to blame. */
export const LOAD_FAILED = "Part of this page did not load. Check your connection, reload the page and try again.";

/** Whether it was a library or a worker that did not arrive. Every browser words it its own way. */
export const isLoadFailure = (reason: unknown) => reason instanceof TypeError && /import|fetch/i.test(reason.message);
