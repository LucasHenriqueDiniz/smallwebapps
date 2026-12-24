import type { AppDefinition } from "@smallwebapps/data";

export const qrCodeGenerator: AppDefinition = {
  slug: "qr-code-generator",
  name: "QR Code That Never Expires",
  category: "Image / Inspection",
  status: "live",
  mode: "embedded",
  layout: "split",
  takes: "text",
  implemented: true,
  shortDescription: "For a link, a Wi-Fi network or a contact. No account, and it keeps working.",
  longDescription:
    "Many free QR codes stop working after a trial, because they point to the maker's own site, which then sends people on to yours. A code made here holds your link itself. Nobody stands in between, so nobody can switch it off or ask for money later.",
  appUrl: "/apps/qr-code-generator/",
  landingUrl: "/apps/qr-code-generator/",
  tags: ["qr code", "wifi qr code", "vcard", "menu", "no expiration", "logo"],
  features: [
    "Links, Wi-Fi networks, contacts and plain text",
    "Your colors, three shapes and a logo in the middle",
    "Read back after every change, to catch a code that phones would miss",
    "SVG for print and a 2400 pixel PNG",
  ],
  faq: [
    { question: "Does it really never expire?", answer: "The code has no end date, because it has nothing to look up. It opens the exact link you wrote for as long as that page exists. If the page moves, the code breaks, so use an address you are going to keep." },
    { question: "Can I change the link after printing?", answer: "No. The link is in the drawing itself. If you expect changes, print a code for a page of yours and change that page." },
    { question: "Can I see how many people scanned it?", answer: "Not from here, because the scans never pass through this site. Your own site's visit counter can tell you if you add something to the link, like ?from=poster." },
    { question: "Is the Wi-Fi password safe?", answer: "It is not sent anywhere. But anybody who scans the code can read it, so make one for the guest network." },
    { question: "How large should I print it?", answer: "At least 2.5 cm (1 inch) for a card or a menu. For a poster, a tenth of the distance people scan from: 20 cm for two meters." },
  ],
  content: {
    howToUse: [
      "Pick what the code opens and fill it in.",
      "Change the colors or the shape, and add a logo if you have one. Keep the code dark on a light background.",
      "Check that the page says the code was read back. Then scan it with your own phone.",
      "Download the SVG for a printer, or the PNG for a document or a message.",
    ],
    limitations: [
      "A long text makes a dense code that needs a larger print. Short links scan from farther away.",
      "A logo covers part of the code. The page adds repair data for it, which also makes the code denser.",
      "The page's own check is not a phone camera. A curved, shiny or dirty surface can still get in the way.",
      "iPhones older than iOS 11 cannot join a Wi-Fi network from a code.",
    ],
    privacy: "What you write stays in this tab. The code is drawn by your browser and nothing is sent or saved.",
  },
  seo: {
    title: "Free QR Code That Never Expires, No Sign Up",
    description: "Make a QR code for a link, Wi-Fi or a contact that never expires. No account and no redirect. Add colors and a logo, download PNG or SVG.",
  },
};
