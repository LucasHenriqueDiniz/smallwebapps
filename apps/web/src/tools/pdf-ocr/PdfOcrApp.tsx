import { useRef, useState } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { OcrLanguage } from "@/components/tools/OcrLanguage";
import { TextResult, ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { useHandedFile } from "@/lib/use-handed-file";
import { LOADING_LABEL, ocrShare, READING, type OcrReport } from "@/lib/ocr-share";
import { openPdf, renderPdfPage } from "@/lib/open-pdf";
import { undecodedImageMessage } from "@/lib/pdf-error";
import { countWords, joinPages } from "./page-text";

const MAX_PAGES = 50;

export default function PdfOcrApp() {
  const [language, setLanguage] = useState("eng");
  const [isRead, setRead] = useState(false);
  const [totalPages, setTotalPages] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fileName, setFileName] = useState("");
  const languageRef = useRef(language);
  const lastFile = useRef<File | null>(null);
  const trip = useTrip();
  useLanding(isRead);

  function turnDown(reason: string) {
    setError(reason);
    return trip.giveBack();
  }

  async function processPdf(file: File) {
    setError("");
    await trip.start(file.name);
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return turnDown("This is not a PDF. Pictures go in Image to Text.");
    lastFile.current = file;
    setRead(false);
    setNotice("");
    setText("");
    setFileName(file.name);
    setTotalPages(0);
    trip.goTo(0, LOADING_LABEL);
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

      let page = 1;
      const follow = (report: OcrReport) => {
        const share = ocrShare(report, page, pageCount);
        if (share !== null) trip.goTo(share, report.status === READING ? `Reading page ${page} of ${pageCount}` : LOADING_LABEL);
      };
      const worker = await createWorker(languageRef.current, 1, { logger: follow });
      try {
        const pages: string[] = [];
        const undecodedPages: number[] = [];
        for (; page <= pageCount; page++) {
          follow({ status: READING, progress: 0 });
          const { canvas, missingImage } = await renderPdfPage(pdf, page, 2);
          if (missingImage) undecodedPages.push(page);
          const { data } = await worker.recognize(canvas);
          pages.push(data.text.trim());
          canvas.width = 0;
          canvas.height = 0;
        }
        const recognized = joinPages(pages);
        if (undecodedPages.length > 0) {
          const message = undecodedImageMessage(undecodedPages);
          if (!recognized) {
            return await turnDown(message);
          }
          setNotice((pageLimit) => `${pageLimit} ${message}`.trim());
        }
        await trip.arrive("Writing it out");
        setText(recognized);
        setRead(true);
        trip.rest();
      } finally {
        await worker.terminate();
      }
    } catch {
      await turnDown("Could not process this PDF. It may be corrupted or password-protected — or recognition failed. Reload the page and try again.");
    }
  }

  /** The language only matters while reading, so a new one reads the same file again. */
  function changeLanguage(code: string) {
    languageRef.current = code;
    setLanguage(code);
    if (lastFile.current) void processPdf(lastFile.current);
  }

  useHandedFile(processPdf);
  const busy = trip.phase !== "rest";
  const words = countWords(text);

  return (
    <>
      <DropZone
        kind="scan"
        title="Drop a scanned PDF here"
        hint={`Every page is drawn and read in this tab, up to ${MAX_PAGES} pages.`}
        accept="application/pdf,.pdf"
        onFile={processPdf}
        trip={trip}
        file={isRead ? fileName : null}
      />
      <OcrLanguage value={language} disabled={busy} onChange={changeLanguage} />

      {error && <ToolError>{error}</ToolError>}

      {isRead && (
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
