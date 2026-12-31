/** The button that cuts, and what to know before pressing it. */
import { Crosshair, Scissors, Square } from "lucide-react";
import type { Video } from "./open-video";
import { keyFrameNote } from "./words";

type Props = {
  video: Video;
  found: { mark: number; key: number } | null;
  /** How far the writing has got, or null when nothing is being written. */
  share: number | null;
  onSave: (isExact: boolean) => void;
  onStop: () => void;
};

export function SaveBar({ video, found, share, onSave, onStop }: Props) {
  if (share !== null) {
    return (
      <div className="trim-save">
        <progress className="trim-progress" value={share} aria-label="Writing the piece" />
        <strong>{Math.round(share * 100)}%</strong>
        <button type="button" className="btn btn-quiet" onClick={onStop}><Square size={17} aria-hidden="true" />Stop</button>
      </div>
    );
  }
  const note = found && keyFrameNote(found.mark, found.key, video.frame);
  return (
    <div className="trim-save">
      <p className="trim-note" role="status" hidden={!note}>{note}</p>
      <button type="button" className="btn" onClick={() => onSave(false)}><Scissors size={19} aria-hidden="true" />Cut the video</button>
      {note && video.canRecode && (
        <>
          <button type="button" className="btn btn-quiet" onClick={() => onSave(true)}><Crosshair size={19} aria-hidden="true" />Cut exactly at my mark</button>
          <span className="trim-muted">Writes the picture again, which takes longer.</span>
        </>
      )}
      {note && !video.canRecode && <span className="trim-muted">This browser cannot write this video again, so it cannot cut on the exact frame.</span>}
    </div>
  );
}
