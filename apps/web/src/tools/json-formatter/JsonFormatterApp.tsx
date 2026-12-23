import { useMemo, useState } from "react";
import { readJson } from "./json";

export default function JsonFormatterApp() {
  const [input, setInput]   = useState('{"tool":"Small Web Apps","status":"ready"}');
  const [indent, setIndent] = useState(2);
  const [copied, setCopied] = useState(false);

  const { error, output, summary } = useMemo(() => readJson(input, indent), [input, indent]);

  function copyOutput() {
    if (!output) return;
    navigator.clipboard.writeText(output).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <>
      {/* Input */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-950">Input JSON</h3>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <label htmlFor="indent-select" className="text-xs font-medium text-slate-500">Indent</label>
            <select
              id="indent-select"
              value={indent}
              onChange={(e) => setIndent(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
            >
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
              <option value={0}>Minified</option>
            </select>
          </div>
        </div>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-64 w-full rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm text-slate-800 outline-none ring-2 ring-transparent transition focus:ring-blue-200"
          spellCheck={false}
          placeholder='Paste your JSON here…'
          aria-label="JSON input"
        />
      </section>

      {/* Output */}
      <section className="flex flex-col gap-4">
        {/* Validation */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-950">Validation</h3>
          <p className={`mt-2 text-sm font-medium ${error ? "text-red-600" : "text-emerald-600"}`}>
            {error
              ? `✗ ${error}`
              : "✓ Valid JSON"}
          </p>
        </div>

        {/* Inspection */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-950">Quick inspection</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
            {(error ? ["Waiting for valid JSON input"] : summary).map((item) => (
              <li key={item} className="flex items-start gap-1.5">
                <span className="mt-0.5 text-slate-300">›</span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Formatted output */}
        <div className="flex-1 rounded-2xl border border-slate-200 bg-slate-950 p-5 text-white">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold">Formatted output</h3>
            {output && (
              <button
                onClick={copyOutput}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-700"
              >
                {copied ? "✓ Copied" : "Copy"}
              </button>
            )}
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap break-words text-sm text-slate-200 leading-relaxed">
            {output || "Fix the JSON input to see formatted output here."}
          </pre>
        </div>
      </section>
    </>
  );
}
