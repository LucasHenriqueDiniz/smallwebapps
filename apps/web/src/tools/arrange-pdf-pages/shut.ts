/** The files still waiting for their password, in the order they came. */
export function shutFiles() {
  let files: File[] = [];
  return {
    all: () => files,
    add: (more: readonly File[]) => void (files = [...files, ...more]),
    leaveOut: () => void (files = files.slice(1)),
    /** Takes out a file whose password was right. Not one that was left out meanwhile: it does not come back. */
    open(file: File): boolean {
      if (!files.includes(file)) return false;
      files = files.filter((one) => one !== file);
      return true;
    },
  };
}
