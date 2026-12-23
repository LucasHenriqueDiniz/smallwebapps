import { useCallback, useRef, useState } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { OcrLanguage } from "@/components/tools/OcrLanguage";
import { Progress, TextResult, ToolError } from "@/components/tools/OcrParts";
import { useHandedFile } from "@/lib/use-handed-file";
import { openPdf, renderPdfPage } from "@/lib/open-pdf";
import { undecodedImageMessage } from "@/lib/pdf-error";
import { countWords, joinPages } from "./page-text";

const MAX_PAGES = 50;
const LOADED = 0.05;

type Status = "idle" | "loading" | "working" | "done" | "error";

export default function PdfOcrApp() {
  const [language, setLanguage] = useState("eng");
  const [status, setStatus] = useState<Status>("idle");
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [pageProgress, setPageProgress] = useState(0);
  const [text, setText] = useState("");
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
    setText("");
    setFileName(file.name);
    setCurrentPage(0);
    setTotalPages(0);
    setPageProgress(0);
    setStatus("loading");
    try {
      const [pdf, { createWorker }] = await Promise.all([
        file.arrayBuffer().then(openPdf),
        import("tesseract.js"),
      ]);
      const pageCount = Math.min(pdf.numPages, MAX_PAGES);
      if (pdf.numPages > MAX_PAGES) {
        setNotice(`This PDF has ${pdf.numPages} pages; only the first ${MAX_PAGES} are processed. Split the PDF to handle the rest.`);
      }
      setTotalPages(pageCount);

      const worker = await createWorker(languageRef.current, 1, {
        logger: (m) => {
          if (m.status === "recognizing text") setPageProgress(m.progress);
        },
      });
      try {
        const pages: string[] = [];
        const undecodedPages: number[] = [];
        for (let i = 1; i <= pageCount; i++) {
          setCurrentPage(i);
          setPageProgress(0);
          setStatus("working");
          const { canvas, missingImage } = await renderPdfPage(pdf, i, 2);
          if (missingImage) undecodedPages.push(i);
          const { data } = await worker.recognize(canvas);
          pages.push(data.text.trim());
          canvas.width = 0;
          canvas.height = 0;
        }
        const recognized = joinPages(pages);
        if (undecodedPages.length > 0) {
          const message = undecodedImageMessage(undecodedPages);
          if (!recognized) {
            setError(message);
            setStatus("error");
            return;
          }
          setNotice((pageLimit) => `${pageLimit} ${message}`.trim());
        }
        setText(recognized);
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
  const words = countWords(text);

  return (
    <>
      <DropZone
        kind="scan"
        title="Drop a scanned PDF here"
        hint={`Every page is drawn and read in this tab, up to ${MAX_PAGES} pages.`}
        accept="application/pdf,.pdf"
        onFile={processPdf}
        busy={busy ? fileName : null}
        file={fileName || null}
      />
      <OcrLanguage value={language} disabled={busy} onChange={changeLanguage} />

      {busy && (
        <Progress
          label={status === "loading" ? "Loading the PDF and the recognition engine. The language is downloaded once, then kept." : `Reading page ${currentPage} of ${totalPages}, ${Math.round(pageProgress * 100)}%`}
          value={status === "working" ? overall : LOADED}
        />
      )}
      {error && <ToolError>{error}</ToolError>}

      {status === "done" && (
        <TextResult
          text={text}
          onText={setText}
          size={`${totalPages} ${totalPages === 1 ? "page" : "pages"}, ${words} ${words === 1 ? "word" : "words"} from ${fileName}`}
          name={fileName.replace(/\.pdf$/i, "") || "extracted-text"}
          notice={notice}
          empty="No text was detected in this PDF. Check the language, and try a cleaner scan if this one is faint or skewed. If the text looks clear, the tool may be unable to decode the image it is stored in."
        />
      )}
    </>
  );
}
