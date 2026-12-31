/** The numbers behind a chart, for anyone who would rather read them. */
import { useState } from "react";

export function TableView({ head, rows }: { head: string[]; rows: () => string[][] }) {
  // A dozen years by the hour is a long table, so it is written when asked for.
  const [isOpen, setOpen] = useState(false);
  return (
    <details className="sh-table" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Show the numbers</summary>
      {isOpen && (
        <div className="sh-table-scroll" tabIndex={0} role="region" aria-label="The numbers">
          <table>
            <thead><tr>{head.map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>
              {rows().map(([label, ...values]) => <tr key={label}><th scope="row">{label}</th>{values.map((value, i) => <td key={i}>{value}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
