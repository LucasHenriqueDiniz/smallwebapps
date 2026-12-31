import type { AppDefinition } from "@smallwebapps/data";

export const heicToJpg: AppDefinition = {
  slug: "heic-to-jpg",
  name: "HEIC to JPG",
  category: "Image / Inspection",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Turn iPhone photos that will not open into JPGs, one or a hundred at once.",
  longDescription:
    "An iPhone saves photos as HEIC, and many Windows computers, older programs and upload forms will not take them. Drop yours here and get JPGs back, turned the right way up and with their colors right.",
  appUrl: "/apps/heic-to-jpg/",
  landingUrl: "/apps/heic-to-jpg/",
  tags: ["heic", "heif", "jpg", "iphone", "convert", "photo"],
  features: [
    "Converts HEIC and HEIF photos to JPG, many at once",
    "Reads the Display P3 colors of an iPhone photo, so they do not come out dull",
    "Keeps the date, the camera and the place, or leaves them out",
    "Downloads one photo or all of them in a zip",
  ],
  faq: [
    { question: "Why is the JPG larger than the HEIC?", answer: "HEIC packs a picture into less space than JPG does. The JPG is saved at high quality, so it often comes out bigger." },
    { question: "Is the date of the photo kept?", answer: "Yes, with the camera and the place, so your photos still sort by day. Choose Leave them out before downloading if you are sending them to somebody who should not know where you were." },
    { question: "What happens to a Live Photo?", answer: "The still picture is converted. The short video that goes with it is a file of its own, and this tool leaves it alone." },
    { question: "Can my iPhone take JPGs instead?", answer: "Yes. Open Settings, then Camera, then Formats, and pick Most Compatible. It applies to photos you take from then on." },
  ],
  content: {
    howToUse: [
      "Drop your HEIC photos on the page, or click to choose them.",
      "Wait for the list. Each row shows the size before and after.",
      "Download one JPG, or all of them in a zip. Your originals do not change.",
    ],
    limitations: [
      "AVIF files are not converted.",
      "A browser that cannot write Display P3, such as Firefox, saves the photo in sRGB, where the most vivid colors are a little softer.",
      "A burst or another file with several pictures gives the main one, and its row says how many others it holds.",
      "The extra brightness (HDR) and the depth that an iPhone stores beside a photo do not go into the JPG.",
      "An iPhone or iPad cannot write a JPG over 16 million pixels here, so a larger photo is made smaller and its row says so.",
    ],
    privacy: "The photos are converted on your device and never uploaded.",
  },
  seo: {
    title: "HEIC to JPG Converter for iPhone Photos",
    description: "Turn HEIC photos into JPG, one or a hundred at once, with their colors, date and place. Nothing is uploaded and there is no limit on how many.",
  },
};
