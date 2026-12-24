import type { GuideContent } from "./types";

const YOUTUBE_HELP = { label: "YouTube Help, View, delete, or turn on or off watch history", href: "https://support.google.com/youtube/answer/95725?hl=en" };

export const content: GuideContent = {
  intro:
    "You can pause your YouTube history, delete it, or have Google delete the old part by itself. Each one leaves a different hole in the file Takeout gives you. If you are here because a year is missing, one of the three is probably why.",
  answer: [
    "Pausing stops new entries. What was there stays.",
    "Deleting takes entries out for good. An export made later does not have them.",
    "Auto-delete keeps doing it, every day, to anything older than the period you chose.",
    "So if you want to keep your history, [export it](/guides/how-to-export-youtube-watch-history/) before you touch any of these.",
  ],
  sections: [
    {
      heading: "What each one looks like in the file",
      body: [
        "The file has no line that says “paused here”. All you get is days with nothing in them, and a holiday looks the same. The shape of the hole is the only clue:",
      ],
      figure: "history-gaps",
    },
    {
      heading: "Pausing",
      body: [
        "While history is off, the videos you watch do not go into it. YouTube's help page says so in those words. The switch works from that day on and does not touch what was already written down.",
        "It belongs to the account and not to the device. Turn it off on the computer and the phone and the TV stop too. If you pause it, write the date down somewhere, because the file will not tell you.",
      ],
      sources: [YOUTUBE_HELP],
    },
    {
      heading: "Deleting",
      body: [
        "You can delete one video, a day, a period or everything. It is gone from the history, and from any export you make after that.",
        "Two things come along with it. YouTube stops recommending videos based on what you deleted. And if you use the “Delete” button to clear a period, the searches from that period go too.",
        "If the history is empty and you do not want recommendations made from it, YouTube takes the suggestions off your home page. Some people do it for that.",
      ],
      sources: [YOUTUBE_HELP],
    },
    {
      heading: "Auto-delete",
      body: [
        "You choose 3, 18 or 36 months once, and from then on whatever gets older than that is removed. It is easy to forget that it is on.",
        "In the file it looks like a history that begins all of a sudden. Turn it on at 18 months, export two years later, and the first entry is from 18 months ago, however long you have had the account.",
        "Take the date of the first entry and count the months to the day of the export. If you get 3, 18 or 36, that is auto-delete. No tool can bring back what it took.",
      ],
      sources: [YOUTUBE_HELP],
    },
    {
      heading: "Where the switches are",
      body: ["All three are in [My Activity](https://myactivity.google.com/), signed in to the account you watch with:"],
      list: [
        "Pause: open the Controls tab and choose “Turn off”.",
        "Delete: open YouTube History, then “Manage history”. Use the X beside a video, or “Delete” for a period.",
        "Auto-delete: open YouTube History, then “Manage history”, then “Auto-delete”.",
      ],
      sources: [YOUTUBE_HELP],
    },
    {
      heading: "What stays when the history goes",
      body: [
        "Your subscriptions, playlists, likes, comments and uploads. They are kept apart from the history and have their own settings, and they are still in the export after you clear it.",
        "The files you downloaded before. Deleting at Google does not reach a copy on your computer. That also makes the copy the only way to keep a history that auto-delete is eating.",
        "Whatever you already gave to another site. Google cannot delete it from there.",
      ],
    },
    {
      heading: "Keeping your own copy",
      body: [
        "Ask for the export first, open the file to see that it works, and only then delete or turn on auto-delete. The export can take days, and its link expires in about a week, so do not leave it for the same evening.",
        "Takeout can also repeat the export by itself, every two months for a year. Choose “Scheduled exports” in its second step and you have a copy from before each part disappears.",
      ],
      sources: [{ label: "Google Account Help, How to download your Google data", href: "https://support.google.com/accounts/answer/3024190?hl=en" }],
    },
  ],
};
