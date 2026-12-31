import { useMemo } from "react";
import { Download } from "lucide-react";
import { saveFile } from "@/lib/save-file";
import { blocksOf, drawnText } from "./text";

/** A plain text mail: quotes set apart, addresses you can press, lines a readable length. */
export function TextBody({ text }: { text: string }) {
  const { blocks, isCut } = useMemo(() => {
    const drawn = drawnText(text);
    return { blocks: blocksOf(drawn.text), isCut: drawn.isCut };
  }, [text]);
  return (
    <div className="mail-text" dir="auto">
      {isCut && (
        <div className="mail-web" role="status">
          <p>This text is very long, so only the start of it is shown here.</p>
          <button type="button" className="btn btn-quiet" onClick={() => saveFile(new File([text], "email-text.txt", { type: "text/plain" }))}><Download size={18} aria-hidden="true" />Save the whole text (.txt)</button>
        </div>
      )}
      {blocks.map(({ depth, pieces }, i) => (
        <p key={i} className={depth ? "is-quote" : undefined} style={depth > 1 ? { marginLeft: `${Math.min(depth - 1, 4) * 14}px` } : undefined}>
          {pieces.map((piece, at) => (piece.href ? <a key={at} href={piece.href} target="_blank" rel="noopener noreferrer" title={piece.href}>{piece.text}</a> : piece.text))}
        </p>
      ))}
      {blocks.length === 0 && <p>This email has no text.</p>}
    </div>
  );
}
