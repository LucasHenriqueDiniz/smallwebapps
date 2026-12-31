/** A strip of a recording with a handle on each mark. Mouse, finger and arrow keys move them. */
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { moveEdge, type Edge, type Piece } from "./piece";
import { formatTime, spokenTime } from "./time";

const STEP = 0.1;
const BIG_STEP = 1;
const NAMES: Record<Edge, string> = { start: "Start", end: "End" };

type Props = {
  /** The stretch of the recording the strip shows. */
  view: { from: number; to: number };
  seconds: number;
  piece: Piece;
  playhead: number;
  decimals: number;
  /** Told to whoever hears the handles: "close up". */
  detail?: string;
  onMove: (piece: Piece, edge: Edge) => void;
  onSeek: (seconds: number) => void;
  onHold?: (edge: Edge) => void;
  onRelease?: (edge: Edge) => void;
  /** What the strip is made of. */
  children: ReactNode;
};

export function PieceBar({ view, seconds, piece, playhead, decimals, detail, onMove, onSeek, onHold, onRelease, children }: Props) {
  const track = useRef<HTMLDivElement>(null);
  /** How far from the mark itself the handle was taken, so it does not jump to the finger. */
  const grip = useRef(0);
  const span = view.to - view.from;
  const at = (value: number) => `${((value - view.from) / span) * 100}%`;
  const inside = (value: number) => Math.min(100, Math.max(0, ((value - view.from) / span) * 100));

  function timeAt(x: number) {
    const box = track.current!.getBoundingClientRect();
    return view.from + Math.min(1, Math.max(0, (x - box.left) / box.width)) * span;
  }

  function take(edge: Edge, event: PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = track.current!.getBoundingClientRect();
    grip.current = event.clientX - (box.left + ((piece[edge] - view.from) / span) * box.width);
    onHold?.(edge);
  }

  function drag(edge: Edge, event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) onMove(moveEdge(piece, edge, timeAt(event.clientX - grip.current), seconds), edge);
  }

  function press(edge: Edge, event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? BIG_STEP : STEP;
    const to: Record<string, number> = { ArrowLeft: piece[edge] - step, ArrowDown: piece[edge] - step, ArrowRight: piece[edge] + step, ArrowUp: piece[edge] + step, Home: 0, End: seconds };
    if (!(event.key in to)) return;
    event.preventDefault();
    onMove(moveEdge(piece, edge, to[event.key], seconds), edge);
  }

  return (
    <div className="piece-bar">
      <div className="piece-track" ref={track} onPointerDown={(event) => { if (event.button === 0) onSeek(timeAt(event.clientX)); }}>
        <div className="piece-content">{children}</div>
        <span className="piece-out" style={{ left: 0, width: `${inside(piece.start)}%` }} />
        <span className="piece-out" style={{ left: `${inside(piece.end)}%`, right: 0 }} />
        <span className="piece-kept" style={{ left: `${inside(piece.start)}%`, width: `${inside(piece.end) - inside(piece.start)}%` }} />
        {playhead >= view.from && playhead <= view.to && <span className="piece-playhead" style={{ left: at(playhead) }} />}
        {(["start", "end"] as const).map((edge) => piece[edge] >= view.from && piece[edge] <= view.to && (
          <div
            key={edge}
            className={`piece-handle is-${edge}`}
            style={{ left: at(piece[edge]) }}
            role="slider"
            tabIndex={0}
            aria-label={detail ? `${NAMES[edge]}, ${detail}` : NAMES[edge]}
            aria-valuemin={0}
            aria-valuemax={Number(seconds.toFixed(2))}
            aria-valuenow={Number(piece[edge].toFixed(2))}
            aria-valuetext={spokenTime(piece[edge], decimals)}
            onPointerDown={(event) => { event.stopPropagation(); take(edge, event); }}
            onPointerMove={(event) => drag(edge, event)}
            onPointerUp={() => onRelease?.(edge)}
            onPointerCancel={() => onRelease?.(edge)}
            onFocus={() => onHold?.(edge)}
            onKeyDown={(event) => press(edge, event)}
          >
            <span aria-hidden="true">{formatTime(piece[edge], decimals)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
