import { Copy, Download, PenLine, Trash2, Type } from "lucide-react";
import type { Stamp } from "./stamp";

type Props = {
  stamps: Stamp[];
  inHand: number | null;
  /** The one in the hand is on a page already. */
  isUsed: boolean;
  /** How many are on the pages. */
  placed: number;
  hasSelected: boolean;
  pages: number;
  isWriting: boolean;
  onSignature: () => void;
  onText: () => void;
  onPick: (stamp: number | null) => void;
  onForget: (stamp: number) => void;
  onEveryPage: () => void;
  onSave: () => void;
};

/** Stays on the screen while the pages scroll under it. */
export function StampBar({ stamps, inHand, isUsed, placed, hasSelected, pages, isWriting, onSignature, onText, onPick, onForget, onEveryPage, onSave }: Props) {
  return (
    <div className="sign-bar">
      <div className="sign-tools">
        <button type="button" onClick={onSignature}><PenLine size={19} aria-hidden="true" />Signature</button>
        <button type="button" onClick={onText}><Type size={19} aria-hidden="true" />Text<span className="sign-wide"> or date</span></button>
        <button type="button" className="btn" disabled={placed === 0 || isWriting} onClick={onSave}><Download size={19} aria-hidden="true" />{isWriting ? "Writing" : "Download"}</button>
      </div>
      {stamps.length > 0 && (
        <ul className="sign-stamps" aria-label="Ready to put on a page">
          {stamps.map(({ id, name, url }) => (
            <li key={id}>
              <button type="button" aria-pressed={id === inHand} aria-label={name} onClick={() => onPick(id === inHand ? null : id)}><img src={url} alt="" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="sign-hint">
        <p aria-live="polite">{hint(stamps.length, inHand !== null, placed, hasSelected)}</p>
        {inHand !== null && !isUsed && <button type="button" onClick={() => onForget(inHand)}><Trash2 size={17} aria-hidden="true" /><span className="sign-wide">Throw it away</span><span className="sign-narrow">Discard</span></button>}
        {inHand === null && hasSelected && pages > 1 && <button type="button" disabled={isWriting} onClick={onEveryPage}><Copy size={17} aria-hidden="true" /><span className="sign-wide">Put it on every page</span><span className="sign-narrow">Every page</span></button>}
      </div>
    </div>
  );
}

function hint(made: number, isHolding: boolean, placed: number, hasSelected: boolean): string {
  if (isHolding) return "Tap the page where it goes.";
  if (made === 0) return "Make your signature, then tap the page where it goes.";
  if (hasSelected) return "Drag it into place. Pull its corner to change the size.";
  return placed === 0 ? "Pick one above, then tap the page." : "Pick one above to put it somewhere else too.";
}
