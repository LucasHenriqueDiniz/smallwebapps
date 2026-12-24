import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro:
    "Takeout gives you your YouTube history as HTML unless you switch it to JSON. Both have the same videos in them. The difference that matters is how they write the date.",
  answer: [
    "Your account is in English or Portuguese and you want to use the [analyzer](/apps/tubetrace/) here: either one works. Leave it as it is.",
    "Your account is in another language: choose JSON.",
    "You want to work on the file yourself: choose JSON.",
  ],
  sections: [
    {
      heading: "The same view in both formats",
      body: [],
      figure: "two-formats",
    },
    {
      heading: "Why the date decides it",
      body: [
        "HTML writes the date in the language of your account, and nothing in the file says which language that is. In `05/01/2026` the 05 could be a day or a month.",
        "The analyzer here reads dates that name the month in English or Portuguese. An entry with any other date is left out of the count, and the page tells you how many were. In JSON the date is written one way everywhere, so nothing is left out.",
      ],
    },
    {
      heading: "How to switch to JSON",
      body: [
        "On [takeout.google.com](https://takeout.google.com/), after you tick “YouTube and YouTube Music”, click “Multiple formats”, scroll to “history” and change HTML to JSON. The [export guide](/guides/how-to-export-youtube-watch-history/) has every step.",
      ],
    },
    {
      heading: "If you already have the HTML",
      body: [
        "Drop it in the analyzer. If the page does not mention skipped entries, every date was read and you are done. If it does, ask for the export again as JSON.",
      ],
    },
    {
      heading: "If you write your own code",
      body: [
        "Use the JSON. Google publishes [the names of its fields](/guides/youtube-watch-history-json-format/). In the HTML nothing is labelled: the first link is the video, the second is the channel and the last line is the date, until Google changes the page. It is also larger, 24 MB for 22,812 entries in the export we checked.",
      ],
      sources: [{ label: "Google for Developers, Data Portability API: My Activity schema reference", href: "https://developers.google.com/data-portability/schema-reference/my_activity" }],
    },
  ],
};
