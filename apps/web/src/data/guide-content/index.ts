import type { GuideContent } from "./types";
import { content as browserBasedPdfToolsSafeAndFast } from "./browser-based-pdf-tools-safe-and-fast";
import { content as csvCleaningBeforeImport } from "./csv-cleaning-before-import";
import { content as howToExportYoutubeWatchHistory } from "./how-to-export-youtube-watch-history";
import { content as jsonFormattingAndValidation } from "./json-formatting-and-validation";
import { content as pauseDeleteYoutubeHistory } from "./pause-delete-youtube-history";
import { content as privacyFirstFileToolsLocalProcessing } from "./privacy-first-file-tools-local-processing";
import { content as resizeCompressImagesLocally } from "./resize-compress-images-locally";
import { content as whatYourYoutubeHistoryReveals } from "./what-your-youtube-history-reveals";
import { content as whyYoutubeWatchCountsDiffer } from "./why-youtube-watch-counts-differ";
import { content as youtubeRecapPastYears } from "./youtube-recap-past-years";
import { content as youtubeTakeoutJsonVsHtml } from "./youtube-takeout-json-vs-html";
import { content as youtubeWatchHistoryJsonFormat } from "./youtube-watch-history-json-format";

/** The text of each guide, by slug. The metadata is in ../guides.ts. */
export const guideContent: Record<string, GuideContent> = {
  "browser-based-pdf-tools-safe-and-fast": browserBasedPdfToolsSafeAndFast,
  "csv-cleaning-before-import": csvCleaningBeforeImport,
  "how-to-export-youtube-watch-history": howToExportYoutubeWatchHistory,
  "json-formatting-and-validation": jsonFormattingAndValidation,
  "pause-delete-youtube-history": pauseDeleteYoutubeHistory,
  "privacy-first-file-tools-local-processing": privacyFirstFileToolsLocalProcessing,
  "resize-compress-images-locally": resizeCompressImagesLocally,
  "what-your-youtube-history-reveals": whatYourYoutubeHistoryReveals,
  "why-youtube-watch-counts-differ": whyYoutubeWatchCountsDiffer,
  "youtube-recap-past-years": youtubeRecapPastYears,
  "youtube-takeout-json-vs-html": youtubeTakeoutJsonVsHtml,
  "youtube-watch-history-json-format": youtubeWatchHistoryJsonFormat,
};
