import { Copy, EyeOff, Trash2 } from "lucide-react";
import { hasCopies, tally, type Mark } from "./marks";
import type { Redaction } from "./use-redaction";

type Props = { redaction: Redaction; pages: number; onRedact: () => void };

function hint({ marks, selected }: Redaction, pages: number): string {
  if (marks.length === 0) return "Drag over what has to go, or tap it.";
  if (selected !== null) return pages > 1 ? "Drag it into place, pull a corner. A header? Put it on every page." : "Drag it into place, pull a corner.";
  return tally(marks);
}

/** Stays on the screen while the pages scroll under it. */
export function MarkBar({ redaction, pages, onRedact }: Props) {
  const { marks, selected, progress, everyPage, remove, removeEverywhere } = redaction;
  const one: Mark | undefined = marks.find(({ id }) => id === selected);
  const isCopied = one !== undefined && hasCopies(marks, one);
  return (
    <div className="redact-bar" data-marked={marks.length > 0 || undefined}>
      <div className="redact-state">
        <strong aria-live="polite">{marks.length === 0 ? "No boxes yet" : tally(marks)}</strong>
        <span>{hint(redaction, pages)}</span>
      </div>
      {one && pages > 1 && (
        <div className="redact-picked">
          <button type="button" onClick={() => everyPage(one, pages)}><Copy size={17} aria-hidden="true" />Same box on every page</button>
          <button type="button" onClick={() => (isCopied ? removeEverywhere(one) : remove(one.id))}><Trash2 size={17} aria-hidden="true" />{isCopied ? "Delete from every page" : "Delete"}</button>
        </div>
      )}
      <button type="button" className="btn redact-go" disabled={marks.length === 0 || progress !== null} onClick={onRedact}>
        <EyeOff size={19} aria-hidden="true" />{progress ? `Page ${Math.min(progress.done + 1, progress.of)} of ${progress.of}` : "Redact and check"}
      </button>
      {progress && <progress value={progress.done} max={progress.of} aria-label="Making the copy" />}
    </div>
  );
}
