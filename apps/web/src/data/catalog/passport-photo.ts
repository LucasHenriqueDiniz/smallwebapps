import type { AppDefinition } from "@smallwebapps/data";

export const passportPhoto: AppDefinition = {
  slug: "passport-photo",
  name: "Passport Photo",
  category: "Image / Inspection",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Size a photo taken at home for a passport or visa, and print copies of it.",
  longDescription:
    "Take a photo against a plain wall and put one line on the top of your head and one on your chin. The page crops it to the size your country asks, with the head at the right height, and lays copies on a sheet for a photo shop or your printer.",
  appUrl: "/apps/passport-photo/",
  landingUrl: "/apps/passport-photo/",
  tags: ["passport photo", "visa photo", "2x2 photo", "35x45", "id photo", "print sheet"],
  features: [
    "Sizes and head measures from each government's own page, with a link to it",
    "A JPG in exact pixels, with its resolution written in the file",
    "A sheet of copies on 10 × 15 cm, A4 or Letter, as PDF or JPG, with marks to cut by",
    "Any other size, in millimetres or inches",
  ],
  faq: [
    { question: "Will the photo be accepted?", answer: "Nobody can promise that here. The page gets the size and the height of the head right. The office that receives it judges the rest: your expression, the light, the background and how recent it is." },
    { question: "Can it remove the background?", answer: "No, and that is on purpose. Several countries refuse a photo that was altered: the United States, for one, says no filters, editing apps or AI. Stand in front of a plain wall instead." },
    { question: "Why is there no download for Canada, France or the United Kingdom?", answer: "Their own rules turn away a photo made this way. Canada takes one only from a commercial photographer or photo studio. France takes one from an authorised photographer or an approved booth. The UK refuses a print cut down from a larger picture." },
    { question: "How do I print it cheaply?", answer: "Download the sheet as a JPG and order it as an ordinary 10 × 15 cm (4 × 6 inch) print. Ask for no cropping or resizing. Then cut along the marks." },
    { question: "How do I take a good photo for it?", answer: "Have somebody else take it, from about an arm and a half away, in daylight that falls evenly on your face. Leave plenty of wall around your head and shoulders, because the crop needs that room." },
  ],
  content: {
    howToUse: [
      "Choose the country and the document, and read what it asks.",
      "Drop the photo.",
      "Drag the top line to the top of your head and the other to your chin. Use Straighten if the head leans.",
      "Download the photo, or a sheet of copies to print at 100%.",
    ],
    limitations: [
      "It does not change the background, the light or your face, and it does not check them.",
      "Only countries whose official page could be checked are listed. For any other, use Other size with the measures you were given.",
      "The rules were checked on 31 December 2026. Look at the linked page before you send anything.",
      "A small or cropped original gives a soft print. The page warns you when there are too few pixels.",
    ],
    privacy: "Your photo stays on your device. Nothing is uploaded or saved, and nothing tries to recognise your face: you place the two lines.",
  },
  seo: {
    title: "Passport Photo Maker With a Print Sheet, No Upload",
    description: "Make a passport or visa photo from a phone picture: exact size, head at the right height, and copies on a 10 × 15 cm, A4 or Letter sheet. Nothing is uploaded.",
  },
};
