import type { AppDefinition } from "@smallwebapps/data";

export const signPdf: AppDefinition = {
  slug: "sign-pdf",
  name: "Sign a PDF",
  category: "PDF Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Draw, type or photograph your signature and put it on the page.",
  longDescription:
    "Somebody sent you a form or a contract to sign and send back. Open it here, make your signature, tap the place where it goes and download the signed copy. No printer, no account and no limit of documents. The contract and your signature never leave your browser.",
  appUrl: "/apps/sign-pdf/",
  landingUrl: "/apps/sign-pdf/",
  tags: ["sign pdf", "signature", "esign", "contract", "initials", "date"],
  features: [
    "Three ways to sign: draw it, type it, or use a photo of it on paper",
    "Dates, names and any other text",
    "Initials on every page with one button",
    "Opens PDFs with a password",
    "Works on turned pages and long documents",
  ],
  faq: [
    { question: "Is a signature made here legally valid?", answer: "In many countries a drawn or typed signature counts for everyday agreements when both sides accept it. This page only puts a picture of it on the PDF. It adds no certificate and no record of who signed or when. For property, court papers, or when the other side asks for a certified signature, use the service they name." },
    { question: "Do you keep my signature?", answer: "No. It exists in this tab until you close it. While the tab is open you can sign several PDFs with the same one." },
    { question: "How do I get a clean signature from paper?", answer: "Sign a white sheet with a dark pen and photograph it from above, close enough that the signature fills most of the picture. The paper is removed, even with a shadow on it, and only the ink stays." },
    { question: "Can the other person change the PDF after I sign?", answer: "Yes, like any PDF. Keep your own copy of what you sent." },
    { question: "Can somebody else sign too?", answer: "Send them the copy you downloaded, and they can open it here and add theirs. The page does not send the file for you." },
  ],
  content: {
    howToUse: [
      "Drop the PDF. If it has a password, you are asked for it.",
      "Press Signature and draw, type or photograph yours.",
      "Tap the page where it goes. Drag it into place and pull its corner to change the size.",
      "Add the date with Text or date. To initial every page, place one and press Put it on every page.",
      "Download the signed copy. Your original does not change.",
    ],
    limitations: [
      "It does not make certified digital signatures, the kind that uses a certificate or a national ID.",
      "A PDF that somebody already signed with a certificate loses that signature when anything is added. The page warns you before you do it.",
      "It adds things on top of the page. It does not change the text of the contract or fill form fields.",
      "A form field with a background color can hide a signature placed on it.",
    ],
    privacy: "The PDF, your signature and the signed copy stay on your device. Nothing is uploaded or saved.",
  },
  seo: {
    title: "Sign a PDF Without an Account or an Upload",
    description: "Draw, type or photograph your signature, put it on the PDF and download it. Add dates and initials on every page. The document stays on your device.",
  },
};
