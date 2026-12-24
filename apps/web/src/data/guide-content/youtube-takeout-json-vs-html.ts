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
      body: [
        "JSON is made for programs. Each view is an object, each piece of it has a name, and the date is written the same way in every country.",
        "HTML is a page made for people. Nothing on it is labelled. A program has to know that the first link is the video, the second is the channel, and the last line is the date.",
      ],
      figure: "two-formats",
    },
    {
      heading: "Why the date decides it",
      body: [
        "HTML writes the date in the language of your account, with its month names and its own time-zone abbreviation. The same evening is `Jan 5, 2026, 8:31:04 PM EST` in one account and `5 de jan. de 2026, 20:31:04 BRT` in another, and nothing in the file says which language it is.",
        "The analyzer here reads English dates, with a 12-hour or a 24-hour clock and the month before or after the day, and Portuguese ones. We checked the Portuguese ones on a real export of 22,812 entries in November 2026. It takes the hour as written and ignores the zone.",
        "It does not guess the rest. In `05/01/2026` the 05 could be a day or a month, so an entry like that is left out of every count, and the page tells you how many were. If yours is in German, Japanese or Hindi, export again as JSON.",
      ],
    },
    {
      heading: "How to switch to JSON",
      body: [
        "On [takeout.google.com](https://takeout.google.com/), after you tick “YouTube and YouTube Music”, click “Multiple formats”. Scroll to “history” and change HTML to JSON. The [export guide](/guides/how-to-export-youtube-watch-history/) has every step.",
        "While you are there, click “All YouTube data included” and keep only the history. Your uploaded videos are what makes an export large.",
      ],
    },
    {
      heading: "If you already have the HTML",
      body: [
        "Drop it in the analyzer, or drop the .zip it came in. If the page does not mention skipped entries, every date was read and you are done.",
        "If it does, ask for the export again as JSON. With only the history in it, most people get the file the same day.",
        "Sometimes you cannot ask again, because the file is an old copy or the account is gone. Then the totals, the channels and the charts are short by the number of entries the page says it skipped. The rest is right.",
      ],
    },
    {
      heading: "How to tell that a tool misread the dates",
      body: ["Not every tool says what it left out. These three signs show it:"],
      list: [
        "The total is far below what you expected. Entries were dropped.",
        "A large part of your views falls on one day, usually today. The tool put today's date wherever it could not read one.",
        "The chart of hours is flat, with as many videos at 3 am as at 3 pm. Nobody watches like that, so those hours are noise.",
      ],
    },
    {
      heading: "Size and speed",
      body: [
        "HTML is larger, because every entry carries its layout with it: 24 MB for 22,812 entries in the export we checked, about 1 KB for a title, two links and a date.",
        "On a laptop that hardly matters. That file, inside a 41 MB .zip, opened in about a second. A phone takes longer with either format, and longest with HTML: with 50,000 invented entries the analyzer needs several seconds, and shows how far it has got.",
        "The layout of the HTML page is not documented, and Google can change it on any day. A program that counts on “the second link is the channel” breaks when that happens. The names in the JSON are published, so they are the safer ground if you write your own code.",
      ],
      sources: [{ label: "Google for Developers, Data Portability API: My Activity schema reference", href: "https://developers.google.com/data-portability/schema-reference/my_activity" }],
    },
  ],
};
