import type { AppDefinition } from "@smallwebapps/data";

export const trimVideo: AppDefinition = {
  slug: "trim-video",
  name: "Trim a Video",
  category: "Video Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Cut the start and the end off a video in seconds, with the picture left as it was filmed.",
  longDescription:
    "The first seconds are a pocket, the last ones are a hand reaching for the button. Put two marks on the video and save what is between them. The picture and the sound are copied, not written again, so it is quick and nothing gets worse.",
  appUrl: "/apps/trim-video/",
  landingUrl: "/apps/trim-video/",
  tags: ["trim video", "cut video", "cut", "shorten video", "mp4", "mov"],
  features: [
    "Frames of the video under the player, with a handle on each mark",
    "No new compression: the copy looks like the original",
    "Stays MP4, MOV, WebM or MKV",
    "Says beforehand when a copy has to start earlier than your mark",
    "Leaves the place and the phone out of the copy",
  ],
  faq: [
    { question: "Why does my copy start a bit before the mark?", answer: "A video stores a whole picture only now and then, often every one to ten seconds, and the frames between describe what changed. A copy has to begin at a whole picture. The page names that moment before you save, and can write the video again if you need the exact frame." },
    { question: "Will it look worse?", answer: "Not when it is copied, which is what the main button does. \"Cut exactly at my mark\" writes the picture again, which can cost a little detail, and HDR colors may come out paler." },
    { question: "Can I cut a part out of the middle?", answer: "No. It keeps one piece, from your first mark to your second." },
    { question: "Does it work with iPhone videos?", answer: "Yes. HEVC and HDR are copied as they are, and a video filmed upright stays upright. A browser that cannot show HEVC still cuts it, without the frames to go by." },
  ],
  content: {
    howToUse: [
      "Drop a video. MP4, MOV, WebM and MKV work, and 3GP when its picture is H.264.",
      "Drag the two handles, type the times, or play it and press Start here and End here.",
      "Press Play the piece to check it.",
      "Cut the video, play the result and download it.",
    ],
    limitations: [
      "A copy can begin only at a whole picture, and can end a few frames after your mark.",
      "Subtitles are left out. So is a sound track in a format the page does not know, and it tells you when that happens.",
      "A 3GP or M4V video comes out as MP4. Many old phones filmed 3GP in H.263 or MPEG-4 Part 2, which this page cannot copy.",
      "Cutting on the exact frame needs a browser that can write video. Where yours cannot, that button is not offered.",
      "We cut a 1 GB video with it in Chrome on a computer. A phone has less room, so a file that large may fail there.",
    ],
    privacy: "Your device does the cutting and the video is never sent anywhere. The copy does not carry the place it was filmed or the name of the phone.",
  },
  seo: {
    title: "Trim a Video Without Losing Quality, No Upload",
    description: "Cut the start and end off an MP4, MOV, WebM or MKV without compressing it again. It takes seconds, stays in your browser and adds no watermark.",
  },
};
