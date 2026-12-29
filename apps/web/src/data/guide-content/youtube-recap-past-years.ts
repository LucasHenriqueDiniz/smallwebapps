import type { GuideContent } from "./types";

const HELP = { label: "YouTube Help, Find & share your YouTube Recap", href: "https://support.google.com/youtube/answer/16723638?hl=en" };
const SHARE_POST = {
  label: "YouTube Official Blog, How to find, share and save your YouTube Recap (3 Dec 2025)",
  href: "https://blog.youtube/news-and-events/how-to-find-share-and-save-your-youtube-recap/",
};

export const content: GuideContent = {
  intro:
    "You cannot open an old YouTube Recap. YouTube deletes them when the year ends, and the first one only came out in December 2025. You can still make one yourself: Google keeps the list of videos you opened, with dates, and gives you a copy if you ask.",
  answer: [
    "Ask Google for your watch history at takeout.google.com. Most people get the file the same day.",
    "Drop the .zip in the [watch history analyzer](/apps/tubetrace/).",
    "Pick 2024, or any other year in the file, and save its cards as images.",
  ],
  sections: [
    {
      heading: "Rebuild a recap for any year",
      body: [],
      steps: [
        "Go to [takeout.google.com](https://takeout.google.com/), click “Deselect all”, then tick only “YouTube and YouTube Music”. If your account is in a language other than English or Portuguese, set the history to JSON. [This guide](/guides/how-to-export-youtube-watch-history/) goes through every screen.",
        "When Google's email arrives, download the .zip. Leave it zipped.",
        "Open the [analyzer](/apps/tubetrace/) and drop the .zip on it. Your browser reads it; the file is not uploaded.",
        "Pick a year at the top, or “Every year” for the whole file. You get nine cards, among them your channel of the year, your top five and the video you kept reopening.",
        "Save the ones you like. Some cards name a video you watched, so look before you post.",
      ],
      figure: "entry-to-card",
    },
    {
      heading: "Why your Recap may not show",
      body: ["If you looked for it in December and found nothing, these are the reasons YouTube gives:"],
      list: [
        "There was not enough watch history. For 2025 YouTube looked at January through late October, and history that was paused or auto-deleted does not count.",
        "You were signed in to another account, or to none.",
        "You are under 13, or under the minimum age in your country.",
        "The account is supervised, a child's account, or a Brand Account you were given access to.",
        "Recap is not offered where you live.",
      ],
      sources: [HELP, SHARE_POST],
    },
    {
      heading: "How long YouTube's own Recap lasts",
      body: [
        "It comes out in December, stays in the You tab until the year ends, and is then deleted for good. Download the cards you want to keep. These were the rules for 2025, and YouTube can change them.",
      ],
      figure: "recap-window",
      sources: [{ label: "YouTube Official Blog, Introducing YouTube Recap (2 Dec 2025)", href: "https://blog.youtube/news-and-events/youtube-recap-2025/" }, HELP, SHARE_POST],
    },
    {
      heading: "What a recap from the file can and cannot tell you",
      body: [
        "The file has one line for each video you opened. What you can count from those lines is in the recap. A tool that shows you hours made them up. Months when your history was paused or deleted are missing here too.",
      ],
      figure: "can-and-cannot",
    },
  ],
};
