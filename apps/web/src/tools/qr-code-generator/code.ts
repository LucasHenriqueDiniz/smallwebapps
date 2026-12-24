import type { Matrix } from "./draw";

/** Null when there is more text than a code can hold. With a logo it is written with the most repair, and holds less. */
export async function matrixOf(payload: string, hasLogo: boolean): Promise<Matrix | null> {
  const { create } = await import("qrcode");
  try {
    const { modules } = create(payload, { errorCorrectionLevel: hasLogo ? "H" : "M" });
    return { size: modules.size, isDark: (row, column) => modules.get(row, column) === 1 };
  } catch {
    return null;
  }
}
