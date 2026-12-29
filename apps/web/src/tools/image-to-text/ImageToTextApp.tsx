import { useRef, useState } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { OcrLanguage } from "@/components/tools/OcrLanguage";
import { TextResult, ToolError, wordsIn } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { opens } from "@/lib/file-kind";
import { LOADING_LABEL, ocrShare, READING, type OcrReport } from "@/lib/ocr-share";
import { useHandedFile } from "@/lib/use-handed-file";
import { useImagePaste } from "@/lib/use-image-paste";

export default function ImageToTextApp() {
  const [language, setLanguage] = useState("eng");
  const [isRead, setRead] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const languageRef = useRef(language);
  const lastFile = useRef<File | null>(null);
  const trip = useTrip();
  useLanding(isRead);

  function turnDown(reason: string) {
    setError(reason);
    return trip.giveBack();
  }

  function follow(report: OcrReport) {
    const share = ocrShare(report);
    if (share !== null) trip.goTo(share, report.status === READING ? "Reading the text" : LOADING_LABEL);
  }

  async function processImage(file: File) {
    setError("");
    await trip.start(file.name);
    if (!opens("image-to-text", file)) return turnDown("This page reads PNG, JPG, WebP, GIF and BMP pictures. Save this one as one of those and try again.");
    lastFile.current = file;
    setRead(false);
    setFileName(file.name);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(languageRef.current, 1, { logger: follow });
      try {
        const { data } = await worker.recognize(file);
        await trip.arrive("Writing it out");
        setText(data.text.trim());
        setRead(true);
        trip.rest();
      } finally {
        await worker.terminate();
      }
    } catch {
      await turnDown("Text recognition failed. Try a different image, or reload the page and try again.");
    }
  }

  /** The language only matters while reading, so a new one reads the same file again. */
  function changeLanguage(code: string) {
    languageRef.current = code;
    setLanguage(code);
    if (lastFile.current) void processImage(lastFile.current);
  }

  const busy = trip.phase !== "rest";
  useImagePaste((file) => { if (!busy) processImage(file); });
  useHandedFile(processImage);
  const words = wordsIn(text);

  return (
    <>
      <DropZone
        kind="photo"
        title="Drop a picture with text in it"
        hint="A photo, a scan or a screenshot: PNG, JPG, WebP or BMP. You can also paste one. Clear printed text reads best."
        accept="image/*"
        onFile={processImage}
        trip={trip}
        file={isRead ? fileName : null}
      />
      <OcrLanguage value={language} disabled={busy} onChange={changeLanguage} />

      {error && <ToolError>{error}</ToolError>}

      {isRead && (
        <TextResult
          text={text}
          onText={setText}
          size={`${words} ${words === 1 ? "word" : "words"} from ${fileName}`}
          name={fileName.replace(/\.[^.]+$/, "") || "extracted-text"}
          empty="No text was detected in this image. Try a sharper image, a tighter crop around the text, or a different language."
        >
          {previewUrl && (
            <details className="mt-4">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-blue-600">Show the picture</summary>
              <img src={previewUrl} alt="Source for text extraction" className="mt-2 max-h-96 max-w-full rounded-xl" />
            </details>
          )}
        </TextResult>
      )}
    </>
  );
}
