import type { AppDefinition } from "@smallwebapps/data";

export const blurPhoto: AppDefinition = {
  slug: "blur-photo",
  name: "Blur Part of a Photo",
  category: "Image / Inspection",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Hide a face, a plate or a name in a photo or a screenshot.",
  longDescription:
    "Draw a box over what nobody should see, and blur it, break it into squares or black it out. You can put as many boxes as you need, each with its own cover. The photo never leaves your browser, which matters when it is a photo you would rather not show.",
  appUrl: "/apps/blur-photo/",
  landingUrl: "/apps/blur-photo/",
  tags: ["blur photo", "censor", "pixelate", "face", "screenshot", "privacy"],
  features: [
    "Blur, pixels or solid black, box by box",
    "Boxes and ovals you can move, stretch and remove",
    "Saves at the full size of the photo",
    "The copy has no GPS position or camera data",
    "Works with a finger, a mouse or the keyboard",
  ],
  faq: [
    { question: "Can somebody undo the blur?", answer: "They cannot get the original back: each covered part is averaged down to a few squares before it is drawn, and the rest is thrown away. What they can do is guess. Large letters or digits leave a shape, so use black for those." },
    { question: "Which one should I use?", answer: "Black for card numbers, addresses, names and codes. Blur or pixels for faces, plates in the distance and backgrounds, where nobody can guess the answer from a blob." },
    { question: "Does it find the faces for me?", answer: "No. You draw each box. A tool that finds faces also misses some, and one missed face is the whole problem." },
    { question: "Is there a watermark?", answer: "No, and no limit of photos either." },
  ],
  content: {
    howToUse: [
      "Drop a photo, choose one, or paste a screenshot.",
      "Drag over a part to cover it. On a phone, tap to drop a box, then drag it into place and pull its corner.",
      "Pick blur, pixels or black for the box you are holding.",
      "Download the copy.",
    ],
    limitations: [
      "One photo at a time.",
      "HEIC photos open in Safari only. In another browser, turn it into a JPG with HEIC to JPG first.",
      "An iPhone may not have the memory to write a photo over 16 megapixels at full size. The copy then comes out smaller, and the page tells you.",
      "A JPG is saved again as a JPG of high quality, which changes it a little.",
    ],
    privacy: "The photo is opened, covered and saved on your device. It is never uploaded.",
  },
  seo: {
    title: "Blur Part of a Photo: Faces, Plates and Names",
    description: "Blur, pixelate or black out a face, a license plate or a name in a photo or screenshot. Full size, no watermark, and the photo stays on your device.",
  },
};
