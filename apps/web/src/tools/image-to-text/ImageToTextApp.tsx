import { useCallback, useRef, useState } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { OcrLanguage } from "@/components/tools/OcrLanguage";
import { Progress, TextResult, ToolError, wordsIn } from "@/components/tools/OcrParts";
import { useHandedFile } from "@/lib/use-handed-file";
import { useImagePaste } from "@/lib/use-image-paste";

type Status = "idle" | "loading-engine" | "recognizing" | "done" | "error";

const ENGINE_LOADED = 0.1;

export default function ImageToTextApp() {
  const [language, setLanguage] = useState("eng");
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const languageRef = useRef(language);
  const lastFile = useRef<File | null>(null);

  const processImage = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (PNG, JPG, WebP, BMP).");
      setStatus("error");
      return;
    }
    lastFile.current = file;
    setError("");
    setText("");
    setProgress(0);
    setFileName(file.name);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setStatus("loading-engine");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(languageRef.current, 1, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setStatus("recognizing");
            setProgress(m.progress);
          }
        },
      });
      try {
        const { data } = await worker.recognize(file);
        setText(data.text.trim());
        setStatus("done");
      } finally {
        await worker.terminate();
      }
    } catch {
      setError("Text recognition failed. Try a different image, or reload the page and try again.");
      setStatus("error");
    }
  }, []);

  /** The language only matters while reading, so a new one reads the same file again. */
  function changeLanguage(code: string) {
    languageRef.current = code;
    setLanguage(code);
    if (lastFile.current) void processImage(lastFile.current);
  }

  const busy = status === "loading-engine" || status === "recognizing";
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
        busy={busy ? fileName : null}
        file={fileName || null}
      />
      <OcrLanguage value={language} disabled={busy} onChange={changeLanguage} />

      {busy && (
        <Progress
          label={status === "loading-engine" ? "Loading the recognition engine. It is downloaded once, then kept." : `Reading the text, ${Math.round(progress * 100)}%`}
          value={status === "recognizing" ? progress : ENGINE_LOADED}
        />
      )}
      {error && <ToolError>{error}</ToolError>}

      {status === "done" && (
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
