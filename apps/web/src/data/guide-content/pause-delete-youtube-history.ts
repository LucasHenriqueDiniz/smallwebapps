import type { GuideContent } from "./types";

const YOUTUBE_HELP = { label: "YouTube Help, View, delete, or turn on or off watch history", href: "https://support.google.com/youtube/answer/95725?hl=en" };

export const content: GuideContent = {
  intro:
    "You can pause your YouTube history, delete it, or have Google delete the old part by itself. Each one leaves a different hole in the file Takeout gives you. If a year is missing from yours, one of the three is probably why.",
  answer: [
    "Pausing stops new entries. What was there stays.",
    "Deleting takes entries out for good. An export made later does not have them.",
    "Auto-delete keeps doing it to anything older than the period you chose.",
    "To keep your history, [export it](/guides/how-to-export-youtube-watch-history/) before you touch any of these.",
  ],
  sections: [
    {
      heading: "What each one looks like in the file",
      body: ["The file has no line that says “paused here”. The shape of the hole is the only clue:"],
      figure: "history-gaps",
    },
    {
      heading: "How to tell if auto-delete is on",
      body: [
        "Take the date of the first entry and count the months to the day of the export. If you get 3, 18 or 36, that is auto-delete. Those are the periods Google offers. No tool can bring back what it took.",
      ],
      sources: [YOUTUBE_HELP],
    },
    {
      heading: "Where the switches are",
      body: ["All three are in [My Activity](https://myactivity.google.com/), signed in to the account you watch with:"],
      list: [
        "Pause: open the Controls tab and choose “Turn off”. It stops for the whole account, phone and TV included.",
        "Delete: open YouTube History, then “Manage history”. Use the X beside a video, or “Delete” for a period. “Delete” also removes the searches from that period, and YouTube stops recommending from what is gone.",
        "Auto-delete: open YouTube History, then “Manage history”, then “Auto-delete”.",
      ],
      sources: [YOUTUBE_HELP],
    },
    {
      heading: "Keeping your own copy",
      body: [
        "Ask for the export first, open the file to see that it works, and only then delete. The export can take days, so do not leave it for the same evening.",
        "Takeout can also repeat the export by itself, every two months for a year: choose “Scheduled exports” in its second step. Deleting at Google does not reach the copies you downloaded.",
        "Your subscriptions, playlists, likes, comments and uploads are kept apart from the history. They are still in the export after you clear it.",
      ],
      sources: [{ label: "Google Account Help, How to download your Google data", href: "https://support.google.com/accounts/answer/3024190?hl=en" }],
    },
  ],
};
