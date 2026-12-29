/** One poster at a time, as large as the screen allows, with the next one an arrow away. */
import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Seen } from "../art/pictures";
import { PosterActions } from "./PosterActions";
import type { Poster, PosterProps } from "./posters";

type Props = { posters: Poster[]; at: number; data: PosterProps; fileFor: (poster: Poster) => string; onMove: (at: number) => void; onClose: () => void };

export function Viewer({ posters, at, data, fileFor, onMove, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { id, name, Draw } = posters[at];
  const step = (by: number) => onMove(Math.min(posters.length - 1, Math.max(0, at + by)));

  useEffect(() => { dialog.current?.showModal(); }, []);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  }
  const closeFromBackdrop = (event: MouseEvent) => { if (event.target === dialog.current) dialog.current?.close(); };

  return (
    <dialog className="tt-viewer" ref={dialog} aria-label={`${name}, card ${at + 1} of ${posters.length}`} onClose={onClose} onKeyDown={onKeyDown} onClick={closeFromBackdrop}>
      <div className="tt-viewer-top">
        <ol aria-hidden="true">{posters.map((poster, i) => <li key={poster.id} data-seen={i <= at || undefined} />)}</ol>
        <button type="button" className="tt-viewer-round" aria-label="Close" onClick={() => dialog.current?.close()}><X size={22} aria-hidden="true" /></button>
      </div>
      <div className="tt-viewer-stage">
        <button type="button" className="tt-viewer-round" aria-label="Previous card" disabled={at === 0} onClick={() => step(-1)}><ArrowLeft size={22} aria-hidden="true" /></button>
        <Seen key={id} className="tt-viewer-sheet"><Draw {...data} /></Seen>
        <button type="button" className="tt-viewer-round" aria-label="Next card" disabled={at === posters.length - 1} onClick={() => step(1)}><ArrowRight size={22} aria-hidden="true" /></button>
      </div>
      <div className="tt-viewer-actions"><PosterActions key={id} box={dialog} file={fileFor(posters[at])} name={name} /></div>
    </dialog>
  );
}
