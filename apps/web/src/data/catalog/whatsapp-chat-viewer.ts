import type { AppDefinition } from "@smallwebapps/data";

export const whatsappChatViewer: AppDefinition = {
  slug: "whatsapp-chat-viewer",
  name: "WhatsApp Chat Viewer and PDF",
  category: "Social / Data",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Opens an exported chat as a conversation, with its photos, and prints it.",
  longDescription:
    "WhatsApp exports a chat as a plain text file with its photos loose beside it. Open that export here and read it as a conversation again, with the photos and voice messages in their places. Search it, jump to a day, and save any part of it as a PDF or a spreadsheet.",
  appUrl: "/apps/whatsapp-chat-viewer/",
  landingUrl: "/apps/whatsapp-chat-viewer/",
  tags: ["whatsapp", "chat export", "whatsapp to pdf", "print chat", "csv"],
  features: [
    "Photos, videos, voice messages and documents in their places",
    "Search that ignores accents and capital letters",
    "A PDF of the whole chat or of the days you pick",
    "Exports from Android and iPhone, with dates in either order",
    "No limit of messages",
  ],
  faq: [
    { question: "Who can read my chat?", answer: "Only you. The file is opened by your browser, in this tab. It is not uploaded and not saved." },
    { question: "Can I use the PDF in court or for a complaint?", answer: "It is a readable copy with every date and name in the export. It does not prove that nobody changed the file. Keep the original export and the phone, and ask your lawyer what the court accepts." },
    { question: "Why are some photos missing?", answer: "Either the chat was exported without media, or it was too long. WhatsApp puts in only the most recent photos of a long chat. The messages stay, with the name of the missing file." },
    { question: "How do I put my messages on the right side?", answer: "Pick your name where it says You are. The export does not say which phone it came from, so the page can only guess it in a chat of two." },
    { question: "Can it open the backup of my phone?", answer: "No. The backup is encrypted, and only WhatsApp opens it. Use Export chat, one chat at a time." },
  ],
  content: {
    howToUse: [
      "On Android, open the chat, tap the three dots, More, Export chat. On an iPhone, open the chat, tap its name, Export chat.",
      "Include the media if you want the photos. Send the file to yourself or save it.",
      "Drop the .zip or .txt here. If the photos came as loose files, pick them all together with the .txt.",
      "Search, or go to a day.",
      "To keep it, pick the days and press Print or save as PDF. In the print window, choose Save as PDF.",
    ],
    limitations: [
      "Exports from phones set to Korean on Android write dates in words, and those are not read.",
      "Reactions, replies and edits are not in what WhatsApp exports.",
      "A chat with thousands of photos makes a very large PDF. Print a few months at a time.",
      "Old iPhones may not play the voice messages.",
      "This site has no connection with WhatsApp or Meta.",
    ],
    privacy: "The chat is opened in this tab and never sent. It is gone when you close it.",
  },
  seo: {
    title: "WhatsApp Chat Viewer — Read, Search, Save as PDF",
    description: "Open an exported WhatsApp chat as a conversation, with its photos. Search it, go to a day, and save it as a PDF or CSV. The chat never leaves your browser.",
  },
};
