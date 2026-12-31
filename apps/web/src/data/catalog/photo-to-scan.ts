import type { AppDefinition } from "@smallwebapps/data";

export const photoToScan: AppDefinition = {
  slug: "photo-to-scan",
  name: "Photo to Scan",
  category: "PDF Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Turn photos of sheets of paper into a straight, clean PDF.",
  longDescription:
    "You photographed a letter or a signed form on the table, at an angle and under a lamp. Drop the photos here and get the pages back flat, with white paper and dark ink, in one PDF.",
  appUrl: "/apps/photo-to-scan/",
  landingUrl: "/apps/photo-to-scan/",
  tags: ["photo to scan", "scan to pdf", "document scanner", "straighten photo", "remove shadow", "jpg to scan"],
  features: [
    "Finds the four corners of the sheet, and lets you move them",
    "Takes out shadows and uneven light",
    "Colour, grey, black and white, or the tones left as they are",
    "Many pages in one PDF, in the order you choose",
    "A4, Letter or the shape of the sheet, or the pages as pictures",
  ],
  faq: [
    { question: "How should I take the photo?", answer: "Lay the sheet flat on a surface darker than the paper, keep all four corners in the picture and hold the phone roughly above it. Daylight or a lamp off to one side both work. A flash leaves a bright spot that stays in the scan." },
    { question: "Can I search the text of the PDF?", answer: "No. The pages are pictures. Run the PDF through Searchable PDF and it writes the words it reads behind them." },
    { question: "It did not find my sheet. Why?", answer: "Usually the paper and what is under it are too alike, or a corner is out of the photo or covered. Drag the four corners yourself; a closer look appears while you drag." },
    { question: "How large will the file be?", answer: "Pages are written at up to 200 dots to the inch. A page of text is usually a few hundred KB in colour and much less in black and white, so ten pages are easy to email." },
  ],
  content: {
    howToUse: [
      "Drop one photo, or all the pages at once.",
      "Check the corners of each page, and drag any that is off.",
      "Choose Colour, Grey, Black and white or As it is.",
      "Put the pages in order and download the PDF.",
    ],
    limitations: [
      "It flattens a sheet seen at an angle. It cannot take out folds or the curve of an open book.",
      "It does not guess which way is up. Use Turn the page.",
      "A deep shadow with a sharp edge can stay in the scan as a grey patch.",
      "Cleaning can take away something pale, such as a light grey box. As it is straightens the page and leaves its tones alone.",
      "Black and white suits text. Light letters on a coloured band, faint pencil and photographs can come out badly or not at all: use Colour or As it is.",
      "The words cannot be searched or copied.",
    ],
    privacy: "The photos and the PDF stay on your device. Nothing is uploaded or saved.",
  },
  seo: {
    title: "Photo to Scan: Straight, Clean PDF From Photos",
    description: "Turn photos of documents into a clean PDF that looks scanned: corners found for you, shadows taken out, many pages in order. Nothing is uploaded.",
  },
};
