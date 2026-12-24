import type { AppDefinition } from "@smallwebapps/data";

export const unlockPdf: AppDefinition = {
  slug: "unlock-pdf",
  name: "Remove a PDF Password",
  category: "PDF Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Type the password one last time and keep a copy that opens without it.",
  longDescription:
    "Bank statements, payslips and lab results arrive with a password, and you type it every time you open them. Drop the PDF here, type the password once and download a copy that opens straight away. The file and the password stay in your browser.",
  appUrl: "/apps/unlock-pdf/",
  landingUrl: "/apps/unlock-pdf/",
  tags: ["unlock pdf", "remove pdf password", "bank statement", "pdf restrictions", "print pdf"],
  features: [
    "Many PDFs at once, with one password for all of them or one each",
    "Takes off the block on printing, copying and editing",
    "Every lock PDF has used, from the first one to 256-bit AES",
    "Text, images, links and form fields stay as they were",
  ],
  faq: [
    { question: "I forgot the password. Can this open the PDF?", answer: "No. It needs the password, and it does not guess. If the PDF came from a bank or an employer, the message it arrived in usually says how the password is made: part of an ID number, or a date of birth." },
    { question: "It opens without a password, but I cannot print or copy. Does this help?", answer: "Yes. That PDF is locked against printing or copying, not against reading. Drop it here and the copy has no such block. You are not asked for anything." },
    { question: "Is it legal to take the password off?", answer: "For a PDF that is yours, or one sent to you to use, it normally is. For somebody else's document, ask them first." },
    { question: "Does my bank's file or my password go anywhere?", answer: "No. The unlocking happens in this tab. You can check: open your browser's network panel, unlock a file and look for an upload." },
  ],
  content: {
    howToUse: [
      "Drop one PDF or many. The page tells you which ones have a password.",
      "Type the password. It is tried on every PDF that is still locked, so statements from one bank open together.",
      "Download the copy, or all of them in one zip.",
    ],
    limitations: [
      "It cannot recover a password nobody knows.",
      "Books and documents protected by a shop or a library app (DRM) are locked in another way and do not open here.",
      "A digital signature inside the PDF stops being valid, because the file changes.",
      "On a phone, a PDF over about 200 MB may not fit in memory.",
    ],
    privacy: "Your PDF is unlocked by your own device. The file and the password are not sent, saved or logged.",
  },
  seo: {
    title: "Remove a PDF Password You Know, Without Uploading",
    description: "Type the password once and get a copy of the PDF that opens without it. Also lifts blocks on printing and copying. Your file and password stay on your device.",
  },
};
