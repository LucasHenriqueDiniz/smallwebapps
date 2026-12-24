import type { AppDefinition } from "@smallwebapps/data";

export const removePhotoMetadata: AppDefinition = {
  slug: "remove-photo-metadata",
  name: "Remove Photo Metadata",
  category: "Image / Inspection",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Take the place, the camera and the date out of your photos before you send them.",
  longDescription:
    "A photo from a phone can say where you were standing when you took it. Drop your photos here to see what each one says, and get copies that say nothing. The picture is not saved again, so it looks exactly the same.",
  appUrl: "/apps/remove-photo-metadata/",
  landingUrl: "/apps/remove-photo-metadata/",
  tags: ["remove exif", "metadata", "gps", "photo", "heic", "privacy"],
  features: [
    "Takes out the GPS position, the camera, the dates, the names and the editing notes",
    "JPG, PNG, WebP, HEIC and AVIF, as many as you want at once",
    "Copies the picture bit by bit, with no loss of quality",
    "Shows what each photo was carrying",
    "Opens each copy again to check that nothing was left",
  ],
  faq: [
    { question: "Will the photo lose quality?", answer: "No. Most tools open the picture and save it again, and a JPG gets a little worse each time. This one copies the picture as it is and leaves the notes behind." },
    { question: "Do WhatsApp and Instagram not do this already?", answer: "They remove the place from photos you post or send the usual way. A photo sent as a document, by email or through a cloud link goes with everything in it." },
    { question: "Why does my clean photo still say Orientation?", answer: "That note says which way is up. Without it, a photo taken with the phone upright would show lying on its side. It says nothing about you." },
    { question: "Can somebody still find out where a photo was taken?", answer: "From the picture, maybe: a street sign, a shop, a view from a window. This tool takes out what is written in the file, not what the picture shows." },
  ],
  content: {
    howToUse: [
      "Drop your photos on the page, or click to choose them. On a phone, pick them from your gallery.",
      "Look at the list. A photo that says where it was taken shows the position.",
      "Download the clean copies. More than one comes in a zip. Your originals do not change.",
    ],
    limitations: [
      "The clip inside a motion photo and the extra layer of an HDR photo go away too. The photo itself stays.",
      "TIFF, RAW, GIF and video files are not cleaned. Save a TIFF or a RAW as a JPG first.",
      "The date in the file name stays. Rename a photo called IMG_20260814 if the day matters.",
    ],
    privacy: "The photos are read and written on your device and never uploaded. Nothing is downloaded either, so it works with the internet off once the page is open.",
  },
  seo: {
    title: "Remove Photo Metadata — GPS, Camera and Date",
    description: "Take the location, the camera and the date out of JPG, PNG, WebP and HEIC photos, many at once and with no loss of quality. Nothing is uploaded.",
  },
};
