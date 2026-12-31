/** A small system of linear equations, by elimination with the largest pivot. Each row ends with its result. */
export function solve(rows: number[][]): number[] | null {
  const n = rows.length;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
    if (Math.abs(rows[pivot][col]) < 1e-12) return null;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    for (let row = col + 1; row < n; row++) {
      const factor = rows[row][col] / rows[col][col];
      for (let i = col; i <= n; i++) rows[row][i] -= factor * rows[col][i];
    }
  }
  const out = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let value = rows[row][n];
    for (let i = row + 1; i < n; i++) value -= rows[row][i] * out[i];
    out[row] = value / rows[row][row];
  }
  return out;
}
