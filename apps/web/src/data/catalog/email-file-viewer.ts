import type { AppDefinition } from "@smallwebapps/data";

export const emailFileViewer: AppDefinition = {
  slug: "email-file-viewer",
  name: "Open MSG, EML and winmail.dat",
  category: "Data Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Read a saved email or a winmail.dat without Outlook, and take the attachments out.",
  longDescription:
    "Somebody sent you a .msg, a .eml or a mystery file called winmail.dat, and your computer does not know what to do with it. Drop it here to read the message and save its attachments.",
  appUrl: "/apps/email-file-viewer/",
  landingUrl: "/apps/email-file-viewer/",
  tags: ["msg", "eml", "winmail.dat", "outlook", "email", "attachments", "tnef"],
  features: [
    "Opens .msg, .eml and winmail.dat, many at once",
    "Saves attachments one by one or all in a zip",
    "Keeps pictures on the web from loading until you ask",
    "Opens emails attached inside an email",
    "Prints the email or saves it as PDF",
  ],
  faq: [
    { question: "What is winmail.dat and why did I get it?", answer: "Outlook can send mail in a format of its own. Mail programs that do not understand it show one attachment called winmail.dat, with your real files packed inside. Open it here to get them out, and ask the sender to send in HTML or plain text next time." },
    { question: "Is my email uploaded anywhere?", answer: "No. The file is read by your browser, in this tab. Pictures stored on the web are the one thing that needs the internet, and they load only if you press the button for them." },
    { question: "Why are pictures missing from the email?", answer: "They are on the sender's server, and loading them tells the sender you opened the message. The page says how many there are and lets you load them." },
    { question: "Can it open a .pst, .ost or .mbox file?", answer: "No. Those hold a whole mailbox. Open them in Outlook or Thunderbird and save the one message you want as .msg or .eml." },
    { question: "Can it open an encrypted email?", answer: "No. Only your own mail program, with your certificate or key, can open it. A signed email opens, but the signature is not checked." },
  ],
  content: {
    howToUse: [
      "Drop the file on the page, or click to choose it. From Outlook, drag the message to a folder first to get a .msg.",
      "Read it, then download the attachments you need, or all of them in a zip.",
      "To keep the message, press Print or save as PDF and choose Save as PDF in the print window.",
    ],
    limitations: [
      "An email can lie about who sent it. This page shows what the file says and checks nothing.",
      "Attachments are not scanned for viruses. Open only what you expected.",
      "The layout can differ from what Outlook shows, above all for mail written in its rich text format.",
      "Fonts, animations and anything that runs inside the email are left out.",
    ],
    privacy: "Your email is read in this tab. It is never uploaded, and the page keeps nothing of it.",
  },
  seo: {
    title: "Open MSG, EML and winmail.dat Files Online",
    description: "Read a .msg or .eml email and pull the files out of winmail.dat without Outlook. Attachments save in one zip, and the email is never uploaded.",
  },
};
