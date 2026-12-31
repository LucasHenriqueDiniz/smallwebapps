/** Draws a few thumbnails at a time, so three hundred do not all start at once. */
export type Task = () => Promise<void>;

export function queueOf(atOnce: number) {
  const waiting: Task[] = [];
  let running = 0;

  function next() {
    while (running < atOnce && waiting.length > 0) {
      running++;
      void waiting
        .shift()!()
        .catch(() => undefined)
        .then(() => {
          running--;
          next();
        });
    }
  }

  /** Gives back the way to take it out again, if it has not started. */
  return function add(task: Task): () => void {
    waiting.push(task);
    next();
    return () => {
      const at = waiting.indexOf(task);
      if (at >= 0) waiting.splice(at, 1);
    };
  };
}
