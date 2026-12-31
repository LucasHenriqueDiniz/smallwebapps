import { useMemo } from "react";
import { blocksOf } from "./text";

/** A plain text mail: quotes set apart, addresses you can press, lines a readable length. */
export function TextBody({ text }: { text: string }) {
  const blocks = useMemo(() => blocksOf(text), [text]);
  return (
    <div className="mail-text" dir="auto">
      {blocks.map(({ depth, pieces }, i) => (
        <p key={i} className={depth ? "is-quote" : undefined} style={depth > 1 ? { marginLeft: `${Math.min(depth - 1, 4) * 14}px` } : undefined}>
          {pieces.map((piece, at) => (piece.href ? <a key={at} href={piece.href} target="_blank" rel="noopener noreferrer" title={piece.href}>{piece.text}</a> : piece.text))}
        </p>
      ))}
      {blocks.length === 0 && <p>This email has no text.</p>}
    </div>
  );
}
