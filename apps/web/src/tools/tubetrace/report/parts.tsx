/** The pieces every section of the report is made of. */
import { createContext, useContext, useState, type PointerEvent, type ReactNode } from "react";
import { UNKNOWN_CHANNEL } from "../history";
import { Cover, type Video } from "./art/pictures";

/** True while the report draws the invented example, whose links lead nowhere. */
export const ExampleContext = createContext(false);

export function Section({ id, title, intro, tone, children }: { id: string; title: string; intro: ReactNode; tone?: "night"; children: ReactNode }) {
  return (
    <section id={`tt-${id}`} className={`tt-section ${tone ? `tt-${tone}` : ""}`} aria-labelledby={`tt-${id}-title`}>
      <header className="tt-section-head">
        <h3 id={`tt-${id}-title`}>{title}</h3>
        <p>{intro}</p>
      </header>
      {children}
    </section>
  );
}

export function VideoTitle({ entry }: { entry: Video }) {
  const isExample = useContext(ExampleContext);
  if (!entry.url || isExample) return <span className="tt-title">{entry.title}</span>;
  return (
    <a className="tt-title" href={entry.url} target="_blank" rel="noopener noreferrer">
      {entry.title}
    </a>
  );
}

export const channelName = (channel: string) => (channel === UNKNOWN_CHANNEL ? "no channel in the file" : channel);

/** A video as a line of a list: its cover, its title, and its channel or whatever is said instead. Null says nothing. */
export function VideoLine({ entry, children = channelName(entry.channel) }: { entry: Video; children?: ReactNode }) {
  return (
    <span className="tt-video">
      <Cover video={entry} />
      <span><VideoTitle entry={entry} />{children && <small>{children}</small>}</span>
    </span>
  );
}

/** The numbers behind a chart, for a screen reader and for anyone who prefers them. */
export function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="tt-table">
      <summary>Show the numbers</summary>
      <div className="tt-table-scroll">
        <table>
          <thead>
            <tr>{head.map((label) => <th key={label} scope="col">{label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(([label, ...values], row) => (
              <tr key={row}>
                <th scope="row">{label}</th>
                {values.map((value, i) => <td key={i}>{typeof value === "number" ? value.toLocaleString("en-US") : value}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

type Tip = { text: string; x: number; y: number };
const TIP_MARGIN = 110;

/**
 * Shows the `data-tip` of whatever mark is under the pointer. One layer per
 * chart: the marks stay plain elements and do not render again when it moves.
 */
export function TipLayer({ className, children }: { className?: string; children: ReactNode }) {
  const [tip, setTip] = useState<Tip | null>(null);
  function follow(event: PointerEvent) {
    const text = (event.target as Element).closest("[data-tip]")?.getAttribute("data-tip");
    const x = Math.max(TIP_MARGIN, Math.min(event.clientX, window.innerWidth - TIP_MARGIN));
    setTip(text ? { text, x, y: event.clientY } : null);
  }
  return (
    <div className={className} onPointerMove={follow} onPointerDown={follow} onPointerLeave={() => setTip(null)}>
      {children}
      {tip && <div className="tt-tip" aria-hidden="true" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>}
    </div>
  );
}

export function Fact({ value, children }: { value: string; children: ReactNode }) {
  return (
    <div className="tt-fact">
      <dt>{children}</dt>
      <dd>{value}</dd>
    </div>
  );
}
