import { useEffect, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { PdfPage } from "@/components/tools/pdf/PdfPage";
import { openPdf } from "@/lib/open-pdf";
import { pictureType } from "./inline";
import type { Part } from "./model";

const MOST_PAGES = 20;
const A4 = 210 / 297;

export const isPdf = ({ name, type }: Part) => type === "application/pdf" || /\.pdf$/i.test(name);
export const canPreview = (part: Part) => Boolean(pictureType(part)) || isPdf(part);

/** A look at a picture or a PDF before it is saved. */
export function Preview({ part }: { part: Part }) {
  return isPdf(part) ? <PdfLook part={part} /> : <PictureLook part={part} />;
}

function PictureLook({ part }: { part: Part }) {
  const [url, setUrl] = useState("");
  const [hasFailed, setFailed] = useState(false);
  useEffect(() => {
    const made = URL.createObjectURL(new Blob([part.read() as BlobPart], { type: pictureType(part) }));
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [part]);
  if (hasFailed) return <p className="mail-problem">This picture cannot be shown. Download it instead.</p>;
  return url ? <img className="mail-picture" src={url} alt={part.name} onError={() => setFailed(true)} /> : null;
}

function PdfLook({ part }: { part: Part }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    let isGone = false;
    let opened: PDFDocumentProxy | null = null;
    // pdf.js takes the bytes for itself, so it gets a copy.
    openPdf(part.read().slice()).then(
      (document) => {
        opened = document;
        if (isGone) void document.loadingTask.destroy();
        else setPdf(document);
      },
      () => { if (!isGone) setProblem("This PDF cannot be shown here. It may need a password. Download it instead."); },
    );
    return () => {
      isGone = true;
      void opened?.loadingTask.destroy();
    };
  }, [part]);
  if (problem) return <p className="mail-problem">{problem}</p>;
  if (!pdf) return <p role="status">Opening the PDF…</p>;
  return (
    <div className="mail-pdf" tabIndex={0} role="region" aria-label={`Pages of ${part.name}`}>
      {Array.from({ length: Math.min(pdf.numPages, MOST_PAGES) }, (_, i) => <PdfPage key={i} pdf={pdf} number={i + 1} shape={A4}>{() => null}</PdfPage>)}
      {pdf.numPages > MOST_PAGES && <p>Download it to see all {pdf.numPages} pages.</p>}
    </div>
  );
}
