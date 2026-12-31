/** Runs each job after the one before it, whether that one worked or not. */
export function inTurn() {
  let last: Promise<unknown> = Promise.resolve();
  return <Result>(job: () => Promise<Result>): Promise<Result> => {
    const mine = last.then(() => job(), () => job());
    last = mine;
    return mine;
  };
}
