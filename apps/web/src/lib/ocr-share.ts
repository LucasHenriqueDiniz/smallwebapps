/** What tesseract.js goes through before it reads a word, in order. */
const LOADING = ["loading tesseract core", "initializing tesseract", "loading language traineddata", "initializing api"];
/** The share of the walk that goes to all of that. The engine and the language are downloads. */
const LOADED = 0.25;

export type OcrReport = { status: string; progress: number };

export const READING = "recognizing text";
export const LOADING_LABEL = "Loading the text reader, kept after the first time";

/** How much of a file is done, from one of tesseract's own reports. Null when the report is about something else. */
export function ocrShare({ status, progress }: OcrReport, page = 1, pages = 1): number | null {
  if (status === READING) return LOADED + (1 - LOADED) * ((page - 1 + progress) / pages);
  const step = LOADING.indexOf(status);
  return step < 0 ? null : LOADED * ((step + progress) / LOADING.length);
}
