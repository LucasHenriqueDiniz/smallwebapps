/** What the text-recognition tools share: progress, failure, and the recognized text. */
import { useState, type ReactNode } from "react";
import { Copy, Download } from "lucide-react";

const COPIED_MS = 1500;

export const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length;

export function Progress({ label, value }: { label: string; value: number }) {
  const percent = `${Math.round(value * 100)}%`;
  return (
    <section className="rounded-2xl bg-white p-6" role="status">
      <p className="m-0 font-semibold">{label}</p>
      <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: percent }} />
      </div>
    </section>
  );
}

export function ToolError({ children }: { children: ReactNode }) {
  return <p className="m-0 rounded-2xl border border-red-200 bg-red-50 p-5 font-medium text-red-700" role="alert">{children}</p>;
}

type TextResultProps = {
  text: string;
  onText: (text: string) => void;
  /** "3 pages, 512 words". */
  size: string;
  /** Name of the .txt, without its extension. */
  name: string;
  notice?: string;
  empty: string;
  children?: ReactNode;
};

export function TextResult({ text, onText, size, name, notice, empty, children }: TextResultProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  }

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: `${name}.txt` }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="rounded-2xl bg-white p-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="m-0 flex-1 basis-48 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
          Extracted text <span className="block text-base font-normal text-slate-600" style={{ fontFamily: "var(--font-body)" }}>{size}</span>
        </h2>
        {text && (
          <>
            <button type="button" className="btn" onClick={copy}><Copy size={19} aria-hidden="true" />{copied ? "Copied" : "Copy text"}</button>
            <button type="button" className="btn btn-quiet" onClick={download}><Download size={19} aria-hidden="true" />Download .txt</button>
          </>
        )}
      </div>
      {notice && <p className="mb-3 mt-0 font-medium text-amber-800">{notice}</p>}
      {text ? (
        <textarea
          value={text}
          onChange={(event) => onText(event.target.value)}
          rows={Math.min(18, Math.max(6, text.split("\n").length + 1))}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-base"
          aria-label="Extracted text (editable)"
        />
      ) : (
        <p className="m-0 text-slate-600">{empty}</p>
      )}
      {children}
    </section>
  );
}
