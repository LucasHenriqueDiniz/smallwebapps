import type { AppDefinition } from "@smallwebapps/data";

export const compressVideo: AppDefinition = {
  slug: "compress-video",
  name: "Compress a Video to a Size",
  category: "Video Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Say 10 MB and get a copy under 10 MB, without uploading the video.",
  longDescription:
    "Discord stops at 10 MB, WhatsApp cuts the quality for you, and email sends large files back. Drop the video, say how large it may be, and the page works out the picture size and the quality that fit. It checks the copy, and writes it again if the size is off.",
  appUrl: "/apps/compress-video/",
  landingUrl: "/apps/compress-video/",
  tags: ["compress video", "discord", "whatsapp", "email", "mp4", "video size"],
  features: [
    "10, 16 or 20 MB, or any size you write",
    "Tells you before it starts how the copy will look",
    "MP4 that phones and chat apps play",
    "No watermark and no limit of length",
    "Leaves the place and the date of the recording out of the copy",
  ],
  faq: [
    { question: "How much worse will it look?", answer: "It depends on how long the video is. A minute of phone video in 10 MB looks good at 720p. Ten minutes in 10 MB looks rough. The page tells you before it starts, and plays the copy so you can judge." },
    { question: "How long does it take?", answer: "Your own device does the work, so a recent laptop takes less time than the video lasts and an old phone takes more. Keep the tab open until it is done." },
    { question: "Why did it write the video twice?", answer: "The first copy came out over the limit, or far under it. An encoder does not hit a size exactly, so the page corrects the quality and writes the video again, four times at most." },
    { question: "My iPhone video does not open. Why?", answer: "iPhones record in HEVC, and some browsers on Windows and Linux cannot read it. Open the page in Safari on the iPhone itself, or in Edge on Windows." },
    { question: "Is the video uploaded?", answer: "No. That is why there is no waiting for an upload, and no limit on the size of the file you drop." },
  ],
  content: {
    howToUse: [
      "Drop a video. MP4, MOV, WebM and MKV work.",
      "Pick where it is going, or write a size.",
      "Read how the copy will look, then press the button.",
      "Play the copy and download it. If it looks too rough, try a larger size.",
    ],
    limitations: [
      "It needs an up to date browser. Where one cannot write MP4 or keep the sound, the page tells you under the copy.",
      "It does not cut the video. If yours is too long for the size, the page says how much of it would fit.",
      "Videos with 60 frames a second come out with 30.",
      "HDR colors may look paler in the copy.",
      "Only the first sound track is kept, and subtitles are left out.",
    ],
    privacy: "The video is read, made smaller and saved by your own device. It is never sent anywhere.",
  },
  seo: {
    title: "Compress Video to 10 MB for Discord, or Any Size",
    description: "Pick 10 MB for Discord, 16 MB for WhatsApp or any other size and get a video under it. No upload, no watermark. Your browser does the work.",
  },
};
