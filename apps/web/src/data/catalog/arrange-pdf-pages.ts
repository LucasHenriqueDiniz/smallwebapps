import type { AppDefinition } from "@smallwebapps/data";

export const arrangePdfPages: AppDefinition = {
  slug: "arrange-pdf-pages",
  name: "Arrange PDF Pages",
  category: "PDF Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Put pages in order, turn the sideways ones, throw some away and join files.",
  longDescription:
    "A scan came out in the wrong order, one sheet is sideways, or three files should be one. Open them here, look at every page, move them where they belong and save a single PDF.",
  appUrl: "/apps/arrange-pdf-pages/",
  landingUrl: "/apps/arrange-pdf-pages/",
  tags: ["merge pdf", "reorder pdf pages", "rotate pdf", "delete pdf pages", "split pdf", "join pdf"],
  features: [
    "Every page as a picture you can drag",
    "Turn, delete or move many pages at once, with undo",
    "Join several PDFs, or keep only some pages of one",
    "Text, links, form fields and picture quality stay as they were",
  ],
  faq: [
    { question: "How do I split a PDF?", answer: "Click the pages you want in the new file, press Keep only the selected pages, and save. For a second part, press Undo, select the other pages and do it again." },
    { question: "Does the quality drop?", answer: "No. The pages are moved as they are. Nothing is drawn or compressed again, and text can still be selected." },
    { question: "Can I add photos as pages?", answer: "No, only PDF files go in." },
    { question: "What happens to a password?", answer: "You type it to open the file. The copy you save has no password." },
  ],
  content: {
    howToUse: [
      "Drop one PDF or several. Their pages show in the order the files came in.",
      "Drag a page to its place. On a phone, drag it by the grip.",
      "Turn or delete pages with the buttons under them, or select several and do it to all.",
      "For a long document, select pages and type a number in Move to.",
      "Save the PDF. Your files do not change.",
    ],
    limitations: [
      "When you join files, the bookmarks and the title come from the first one you opened. Those of the others are lost.",
      "A bookmark or a link that pointed at a page you removed goes nowhere.",
      "A digital signature made with a certificate stops being valid, because the file changes.",
      "Fields with the same name in two joined forms are renamed, so each keeps its own value.",
      "On a phone, a very long or heavy file may not fit in memory. For more than a few hundred pages, use a computer.",
    ],
    privacy: "Your PDFs are opened and written by your own device. Nothing is uploaded or saved.",
  },
  seo: {
    title: "Reorder, Rotate, Delete and Merge PDF Pages",
    description: "See every page, drag them into order, turn the sideways ones, delete some or join several PDFs. Text and quality stay as they were. Nothing is uploaded.",
  },
};
