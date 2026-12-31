import { useLayoutEffect, useRef } from "react";
import { ArrowRight, Download, ShieldCheck, TriangleAlert } from "lucide-react";
import { readableSize } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import type { Redacted } from "./redact";
import { bare, checked, partly, stillThere, unread } from "./report";

/** The copy, what was looked at in it, and what is still in plain sight. */
export function Outcome({ result, pages, onPage }: { result: Redacted; pages: number; onPage: (page: number) => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { bytes, fileName, found, inName, cut, stray, blind } = result;
  const { shown, more } = stillThere(found);
  const halves = partly(cut);
  const toPage = (text: string, page: number) => (
    <li key={text}>
      <TriangleAlert size={20} aria-hidden="true" />
      <span>{text}</span>
      <button type="button" onClick={() => onPage(page)}>Go to page {page}<ArrowRight size={16} aria-hidden="true" /></button>
    </li>
  );
  const save = () => saveFile(new File([bytes as BlobPart], fileName, { type: "application/pdf" }));

  // Asked for from far down the document, it would arrive out of sight.
  // Before the ant throws it out: measured in flight, it would seem to be somewhere else.
  useLayoutEffect(() => {
    heading.current!.focus({ preventScroll: true });
    heading.current!.closest("section")!.scrollIntoView({ block: "nearest" });
  }, [result]);

  return (
    <section className="redact-outcome grid gap-5 rounded-2xl bg-white p-6">
      <div className="flex flex-wrap items-center gap-4">
        <span className="redact-seal"><ShieldCheck size={30} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1 basis-64">
          <h2 ref={heading} tabIndex={-1} className="m-0 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{checked(pages)}</h2>
          <p className="m-0 break-words text-slate-600">{fileName}, {readableSize(bytes.length)}. Only pictures of the pages: no links, attached files, title or author.</p>
        </div>
        <button type="button" className="btn" onClick={save}><Download size={19} aria-hidden="true" />Download</button>
      </div>
      {(cut.length > 0 || found.length > 0 || inName.length > 0 || stray.length > 0 || blind > 0) && (
        <ul className="redact-warnings" role="alert">
          {halves.shown.map(({ text, page }) => toPage(text, page))}
          {halves.rest && <li><TriangleAlert size={20} aria-hidden="true" /><span>{halves.rest}</span></li>}
          {shown.map(({ text, page }) => toPage(text, page))}
          {more > 0 && <li><TriangleAlert size={20} aria-hidden="true" /><span>And {more} more {more === 1 ? "word is" : "words are"} still on pages you did not cover.</span></li>}
          {inName.length > 0 && <li><TriangleAlert size={20} aria-hidden="true" /><span>“{inName[0]}” is in the file name. Rename the copy before you send it.</span></li>}
          {stray.map((one) => toPage(bare(one), one.page))}
          {blind > 0 && <li><TriangleAlert size={20} aria-hidden="true" /><span>{unread(blind)}</span></li>}
        </ul>
      )}
    </section>
  );
}
