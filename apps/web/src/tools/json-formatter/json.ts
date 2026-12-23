const JSON_TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g;

/**
 * `json` has to be valid already. Works on the text and moves whitespace only,
 * because `JSON.parse` rounds long numbers, sorts keys such as "10" and "2" and
 * drops a repeated key.
 */
function formatJson(json: string, indent: number): string {
  const tokens = json.match(JSON_TOKEN) ?? [];
  const lines: string[] = [];
  let depth = 0;
  const newLine = () => (indent ? `\n${" ".repeat(indent * depth)}` : "");

  tokens.forEach((token, index) => {
    if (token === "{" || token === "[") {
      depth++;
      const isEmpty = tokens[index + 1] === "}" || tokens[index + 1] === "]";
      lines.push(token, isEmpty ? "" : newLine());
    } else if (token === "}" || token === "]") {
      depth--;
      const isEmpty = tokens[index - 1] === "{" || tokens[index - 1] === "[";
      lines.push(isEmpty ? "" : newLine(), token);
    } else if (token === ",") {
      lines.push(token, newLine());
    } else {
      lines.push(token === ":" && indent ? ": " : token);
    }
  });
  return lines.join("");
}

function summarizeJson(value: unknown, json: string): string[] {
  if (Array.isArray(value)) {
    return [`Top-level type: Array`, `Length: ${value.length} items`];
  }
  if (value && typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>);
    return [
      `Top-level type: Object`,
      `Keys (${keys.length}): ${keys.slice(0, 6).join(", ")}${keys.length > 6 ? "…" : ""}`,
    ];
  }
  return [`Top-level type: ${value === null ? "null" : typeof value}`, `Value: ${json.trim()}`];
}

/** Exactly one of `error` and `output` is filled in. `false`, `0`, `null` and `""` are valid documents. */
export function readJson(json: string, indent: number): { error: string; output: string; summary: string[] } {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid JSON", output: "", summary: [] };
  }
  return { error: "", output: formatJson(json, indent), summary: summarizeJson(value, json) };
}
