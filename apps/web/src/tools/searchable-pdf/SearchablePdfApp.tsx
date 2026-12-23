import { useCallback, useRef, useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { OcrLanguage } from "@/components/tools/OcrLanguage";
import { Progress, ToolError } from "@/components/tools/OcrParts";
import { readableSize } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { openPdf, renderPdfPage } from "@/lib/open-pdf";
import { undecodedImageMessage } from "@/lib/pdf-error";
import { placeWord } from "./text-layer";

// Restricted to languages whose alphabets fit the WinAnsi encoding of the
// standard PDF fonts: the invisible text layer cannot encode other scripts.
const LANGUAGES = ["eng", "por", "spa", "fra", "deu", "ita", "nld"];

const MAX_PAGES = 50;
const LOADED = 0.05;

type Status = "idle" | "loading" | "working" | "done" | "error";

interface OcrWord {
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

export default function SearchablePdfApp() {
  const [language, setLanguage] = useState("eng");
  const [status, setStatus] = useState<Status>("idle");
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [pageProgress, setPageProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState("");
  const [resultSize, setResultSize] = useState(0);
  const [wordTotal, setWordTotal] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fileName, setFileName] = useState("");
  const languageRef = useRef(language);
  const lastFile = useRef<File | null>(null);

  const processPdf = useCallback(async (file: File) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      setStatus("error");
      return;
    }
    lastFile.current = file;
    setError("");
    setNotice("");
    setResultUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setResultSize(0);
    setWordTotal(0);
    setFileName(file.name);
    setCurrentPage(0);
    setTotalPages(0);
    setPageProgress(0);
    setStatus("loading");
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const [pdf, { createWorker }, { PDFDocument, StandardFonts, degrees, rgb }] = await Promise.all([
        openPdf(bytes.slice()),
        import("tesseract.js"),
        import("pdf-lib"),
      ]);
      const outDoc = await PDFDocument.load(bytes, { ignoreEncryption: false });
      const font = await outDoc.embedFont(StandardFonts.Helvetica);
      const pageCount = Math.min(pdf.numPages, MAX_PAGES);
      if (pdf.numPages > MAX_PAGES) {
        setNotice(`This PDF has ${pdf.numPages} pages; only the first ${MAX_PAGES} received a text layer. Split the PDF to handle the rest.`);
      }
      setTotalPages(pageCount);

      const worker = await createWorker(languageRef.current, 1, {
        logger: (m) => {
          if (m.status === "recognizing text") setPageProgress(m.progress);
        },
      });
      try {
        const undecodedPages: number[] = [];
        let recognizedWords = 0;
        for (let i = 1; i <= pageCount; i++) {
          setCurrentPage(i);
          setPageProgress(0);
          setStatus("working");
          const { canvas, viewport, missingImage } = await renderPdfPage(pdf, i, 2);
          if (missingImage) undecodedPages.push(i);
          const { data } = await worker.recognize(canvas, {}, { blocks: true, text: true });
          canvas.width = 0;
          canvas.height = 0;

          const words: OcrWord[] = [];
          for (const block of data.blocks ?? [])
            for (const para of block.paragraphs)
              for (const line of para.lines)
                for (const w of line.words) words.push({ text: w.text, bbox: w.bbox });

          const outPage = outDoc.getPage(i - 1);
          for (const w of words) {
            const text = w.text.trim();
            const { x, y, size, rotation } = placeWord(w.bbox, viewport);
            if (!text || size === 0) continue;
            try {
              outPage.drawText(text, {
                x,
                y,
                size,
                rotate: degrees(rotation),
                font,
                color: rgb(0, 0, 0),
                opacity: 0,
              });
              recognizedWords++;
            } catch {
              // Word contains characters the standard font cannot encode — skip it.
            }
          }
        }
        if (undecodedPages.length > 0) {
          const message = undecodedImageMessage(undecodedPages);
          if (recognizedWords === 0) {
            setError(message);
            setStatus("error");
            return;
          }
          setNotice((pageLimit) => `${pageLimit} ${message}`.trim());
        }
        const outBytes = await outDoc.save();
        const blob = new Blob([outBytes as BlobPart], { type: "application/pdf" });
        setResultUrl(URL.createObjectURL(blob));
        setResultSize(blob.size);
        setWordTotal(recognizedWords);
        setStatus("done");
      } finally {
        await worker.terminate();
      }
    } catch {
      setError("Could not process this PDF. It may be corrupted or password-protected — or recognition failed. Reload the page and try again.");
      setStatus("error");
    }
  }, []);

  /** The language only matters while reading, so a new one reads the same file again. */
  function changeLanguage(code: string) {
    languageRef.current = code;
    setLanguage(code);
    if (lastFile.current) void processPdf(lastFile.current);
  }

  useHandedFile(processPdf);
  const busy = status === "loading" || status === "working";
  const overall = totalPages > 0 ? (currentPage - 1 + pageProgress) / totalPages : 0;
  const outName = (fileName.replace(/\.pdf$/i, "") || "document") + "-searchable.pdf";

  return (
    <>
      <DropZone
        kind="scan"
        title="Drop a scanned PDF here"
        hint={`You get the same PDF back, with text you can select and search. Up to ${MAX_PAGES} pages, read in this tab.`}
        accept="application/pdf,.pdf"
        onFile={processPdf}
        busy={busy ? fileName : null}
        file={fileName || null}
      />
      <OcrLanguage value={language} disabled={busy} onChange={changeLanguage} only={LANGUAGES} />

      {busy && (
        <Progress
          label={status === "loading" ? "Loading the PDF and the recognition engine. The language is downloaded once, then kept." : `Adding text to page ${currentPage} of ${totalPages}, ${Math.round(pageProgress * 100)}%`}
          value={status === "working" ? overall : LOADED}
        />
      )}
      {error && <ToolError>{error}</ToolError>}

      {status === "done" && resultUrl && (
        <section className="rounded-2xl bg-white p-6">
          <h2 className="m-0 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>Your searchable PDF is ready</h2>
          <p className="mb-0 mt-1 text-slate-600">
            {totalPages} {totalPages === 1 ? "page" : "pages"}, {wordTotal.toLocaleString("en-US")} {wordTotal === 1 ? "word" : "words"} in the invisible text layer{resultSize > 0 ? `, ${readableSize(resultSize)}` : ""}.
          </p>
          {notice && <p className="mb-0 mt-2 font-medium text-amber-800">{notice}</p>}
          {wordTotal === 0 && (
            <p className="mb-0 mt-2 text-slate-600">
              No text was recognized. The download still works, but nothing in it will be selectable. Check the language and the quality of the scan. If the text looks clear, the tool may be unable to decode the image it is stored in.
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={resultUrl} download={outName} className="btn"><Download size={19} aria-hidden="true" />Download {outName}</a>
            <a href={resultUrl} target="_blank" rel="noopener noreferrer" className="btn btn-quiet"><ExternalLink size={19} aria-hidden="true" />Preview in new tab</a>
          </div>
          <p className="mb-0 mt-4 text-slate-600">
            Open it and search for a word (Ctrl or Cmd + F). Selection follows what was recognized, so proofread anything you copy.
          </p>
        </section>
      )}
    </>
  );
}
