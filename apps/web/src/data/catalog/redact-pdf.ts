import type { AppDefinition } from "@smallwebapps/data";

export const redactPdf: AppDefinition = {
  slug: "redact-pdf",
  name: "Redact a PDF",
  category: "PDF Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Black out a number, a name or an address so that it is gone from the file.",
  longDescription:
    "A statement or a contract often has to be passed on without an ID number, an address or a name. A black rectangle drawn over text only hides it: the words are still underneath and can be copied. Here they leave the file.",
  appUrl: "/apps/redact-pdf/",
  landingUrl: "/apps/redact-pdf/",
  tags: ["redact pdf", "black out pdf", "remove text from pdf", "censor pdf", "hide information"],
  features: [
    "Boxes on any page, or the same box on every page",
    "The copy is opened and checked before you can download it",
    "Says where a covered word can still be read",
    "Opens PDFs with a password",
  ],
  faq: [
    { question: "Is the text removed, or only covered?", answer: "Removed. A page with a box is a picture in the copy, with the black painted into it, so there is nothing under the black. The copy is opened and checked before you get it." },
    { question: "How can I check for myself?", answer: "Open the copy, search it for the word you covered, and try to select the text of a covered page." },
    { question: "Does it find every place a name appears?", answer: "No, you mark each one. It does tell you when a word under a box can still be read somewhere else, as long as the PDF has real text. It cannot read a scan without it, or words inside pictures." },
    { question: "Can the hidden words be brought back from the copy?", answer: "Not from the copy. Your original still has them, so send the file that ends in -redacted." },
  ],
  content: {
    howToUse: [
      "Drop the PDF. If it has a password, you are asked for it.",
      "Drag a box over what has to go, or tap it. Move it and pull its corner until nothing peeks out.",
      "For a header or a footer, select the box and press Same box on every page.",
      "Press Redact and check. Read what it says is still visible elsewhere.",
      "Download the copy. Your original does not change.",
    ],
    limitations: [
      "Every page of the copy is a picture: its words cannot be selected or searched, and the file may grow.",
      "Pages with a box keeps the text of the pages you did not mark. A page with form fields, comments or layers, or one that holds something it does not show, becomes a picture all the same.",
      "The copy has no outline, links between pages, attached files, title or author.",
      "Only what is under a box is covered. The same name may be in the file name, on another page or inside a photo.",
      "The size of a box still shows roughly how long the hidden word was.",
      "A digital signature made with a certificate does not carry over.",
      "A long document takes time and memory, most of all on a phone.",
    ],
    privacy: "The PDF and the redacted copy stay on your device. Nothing is uploaded or saved.",
  },
  seo: {
    title: "Redact a PDF So the Text Is Really Gone",
    description: "Black out names, numbers and addresses in a PDF. The covered words are removed from the file, not just hidden, and the copy is checked. Nothing is uploaded.",
  },
};
