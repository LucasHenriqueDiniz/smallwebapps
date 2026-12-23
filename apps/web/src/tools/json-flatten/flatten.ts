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

/** Whether these are the keys of an array of that many items, in any order. */
const areIndexes = (keys: string[]) => {
  const present = new Set(keys);
  return keys.length > 0 && keys.every((_, index) => present.has(String(index)));
};

function withArrays(node: Map<string, unknown>): unknown {
  const entries = [...node].map(([key, child]) => [key, child instanceof Map ? withArrays(child) : child] as const);
  const keys = entries.map(([key]) => key);
  if (areIndexes(keys)) return entries.sort(([a], [b]) => Number(a) - Number(b)).map(([, child]) => child);
  // `fromEntries` defines each key on the object itself, so `__proto__` is a key like any other.
  return Object.fromEntries(entries);
}

/** The way back from `flatten`. Throws when a path runs through a key that already holds a value. */
export function unflatten(flat: Record<string, unknown>, sep = "."): unknown {
  const root = new Map<string, unknown>();
  for (const [path, value] of Object.entries(flat)) {
    const keys = path.split(sep);
    const last = keys.pop()!;
    let node = root;
    for (const key of keys) {
      if (!node.has(key)) node.set(key, new Map());
      const next = node.get(key);
      if (!(next instanceof Map)) throw new Error(`"${path}" needs "${key}" to hold other keys, but it already has a value.`);
      node = next;
    }
    if (node.has(last)) throw new Error(`"${path}" already holds other keys, so it cannot have a value too.`);
    node.set(last, value);
  }
  return withArrays(root);
}
