/** The rankings and the history as files for a spreadsheet. */
import { useState } from "react";
import { Download } from "lucide-react";
import { saveFile } from "@/lib/save-file";
import { csvFile, historyCsv, rankingCsv } from "./csv-out";
import type { History } from "./history";
import type { Measure } from "./rank";
import type { Scope } from "./scope";
import { useStillHere } from "./use-still-here";
import { count } from "./words";

export function Saves({ history, scope, measure }: { history: History; scope: Scope; measure: Measure }) {
  const [share, setShare] = useState<number | null>(null);
  const span = scope.year ?? "all-years";
  const here = useStillHere();

  async function saveHistory() {
    setShare(0);
    const content = await historyCsv(history, setShare);
    if (!here.current) return;
    saveFile(csvFile(content, "listening-history.csv"));
    setShare(null);
  }

  return (
    <section className="sh-card" data-result aria-labelledby="sh-save">
      <h3 id="sh-save">Take it to a spreadsheet</h3>
      <p>The rankings follow what is picked above. The history holds all {count(history.count, "play")}, private sessions and videos included.</p>
      <p className="sh-actions">
        <button type="button" className="btn" onClick={() => saveFile(csvFile(rankingCsv(history, scope.plays, measure), `listening-top-${span}.csv`))}><Download size={19} aria-hidden="true" />Rankings (CSV)</button>
        <button type="button" className="btn btn-quiet" disabled={share !== null} onClick={() => void saveHistory()}><Download size={19} aria-hidden="true" />{share === null ? "Every play (CSV)" : `Writing… ${Math.round(share * 100)}%`}</button>
      </p>
    </section>
  );
}
