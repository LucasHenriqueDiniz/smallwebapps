const isEmpty = (value: unknown) => value !== null && typeof value === "object" && Object.keys(value).length === 0;

/** Every value under its full path. An empty object or array has no path below it, so it is a value too. */
export function flatten(root: unknown, sep = "."): unknown {
  if (isEmpty(root)) return root;

  const result: Record<string, unknown> = {};
  function recurse(value: unknown, path?: string) {
    if (value === null || typeof value !== "object" || isEmpty(value)) {
      result[path ?? ""] = value;
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      recurse(child, path === undefined ? key : `${path}${sep}${key}`);
    }
  }
  recurse(root);
  return result;
}
