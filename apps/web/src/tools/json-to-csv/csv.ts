import { toCsv } from "@/lib/csv";
import { exactText, parseExactJson, stringifyExact } from "@/lib/exact-json";

export type Delimiter = "," | ";" | "\t";

function toCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? stringifyExact(value) : exactText(value);
}

export function jsonToCsv(input: string, delimiter: Delimiter, includeHeaders: boolean): { csv: string; error: string; rows: number } {
  try {
    const data = parseExactJson(input);
    if (!Array.isArray(data)) return { csv: "", error: "Input must be a JSON array of objects.", rows: 0 };
    if (data.length === 0) return { csv: "", error: "Array is empty.", rows: 0 };
    const stray = data.findIndex((row: unknown) => row === null || typeof row !== "object");
    if (stray >= 0) {
      return { csv: "", error: `Input must be a JSON array of objects. Item ${stray + 1} is ${stringifyExact(data[stray])}.`, rows: 0 };
    }

    const keys = Array.from(new Set(data.flatMap((row: object) => Object.keys(row))));
    const rows = data.map((row: Record<string, unknown>) => keys.map((key) => toCell(row[key])));
    return { csv: toCsv(includeHeaders ? [keys, ...rows] : rows, delimiter), error: "", rows: data.length };
  } catch (e) {
    return { csv: "", error: e instanceof Error ? e.message : "Invalid JSON", rows: 0 };
  }
}
