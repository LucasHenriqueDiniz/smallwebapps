/** Everything that sets the two marks: the strip, a close up for long recordings, the times and the player's buttons. */
import { useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { closeUpAround, NEEDS_CLOSE_UP, placeEdge, type Edge, type Piece } from "./piece";
import { PieceBar } from "./PieceBar";
import { formatTime } from "./time";
import { TimeField } from "./TimeField";
import type { Player } from "./use-player";
import "./piece.css";

type Props = {
  seconds: number;
  piece: Piece;
  onPiece: (piece: Piece) => void;
  player: Player;
  decimals: number;
  /** The picture of a stretch of the recording: its frames, or its waveform. */
  strip: (from: number, to: number, piece: Piece) => ReactNode;
};

export function PiecePicker({ seconds, piece, onPiece, player, decimals, strip }: Props) {
  const [edge, setEdge] = useState<Edge>("start");
  /** The middle of the close up. It stays put while a handle is dragged inside it. */
  const [middle, setMiddle] = useState(0);
  const isLong = seconds > NEEDS_CLOSE_UP;
  const closeUp = closeUpAround(middle, seconds);

  function hold(which: Edge) {
    setEdge(which);
    if (piece[which] < closeUp.from || piece[which] > closeUp.to || which !== edge) setMiddle(piece[which]);
  }

  /** From the whole strip, or from a field: the close up goes where the mark went. */
  function set(next: Piece, which: Edge) {
    onPiece(next);
    setEdge(which);
    setMiddle(next[which]);
    player.seek(next[which]);
  }

  function nudge(next: Piece, which: Edge) {
    onPiece(next);
    player.seek(next[which]);
    if (next[which] < closeUp.from || next[which] > closeUp.to) setMiddle(next[which]);
  }

  const bar = { seconds, piece, decimals, playhead: player.time, onSeek: player.seek };
  return (
    <div className="piece">
      <PieceBar {...bar} view={{ from: 0, to: seconds }} onMove={set} onHold={hold}>{strip(0, seconds, piece)}</PieceBar>
      {isLong && (
        <div className="piece-close">
          <p>Close up: {Math.round(closeUp.to - closeUp.from)} seconds around the {edge}, from {formatTime(closeUp.from, 0)} to {formatTime(closeUp.to, 0)}</p>
          <PieceBar {...bar} view={closeUp} detail="close up" onMove={nudge} onHold={setEdge} onRelease={(which) => setMiddle(piece[which])}>{strip(closeUp.from, closeUp.to, piece)}</PieceBar>
        </div>
      )}
      <div className="piece-controls">
        {(["start", "end"] as const).map((which) => (
          <div key={which} className="piece-mark">
            <TimeField label={which === "start" ? "Start" : "End"} value={piece[which]} decimals={decimals} onValue={(value) => set(placeEdge(piece, which, value, seconds), which)} />
            <button type="button" className="btn btn-quiet" disabled={!player.canPlay} onClick={() => set(placeEdge(piece, which, player.time, seconds), which)}>
              {which === "start" ? "Start here" : "End here"}
            </button>
          </div>
        ))}
        <div className="piece-play">
          <button type="button" className="btn btn-quiet" disabled={!player.canPlay} onClick={() => player.playPiece(piece)}>
            {player.isPlaying ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}{player.isPlaying ? "Stop" : "Play the piece"}
          </button>
          <p><strong>{formatTime(piece.end - piece.start, decimals)}</strong> of {formatTime(seconds, decimals)}</p>
        </div>
      </div>
    </div>
  );
}
