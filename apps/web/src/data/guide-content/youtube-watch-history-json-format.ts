import type { GuideContent } from "./types";

const SCHEMA = { label: "Google for Developers, Data Portability API: My Activity schema reference", href: "https://developers.google.com/data-portability/schema-reference/my_activity" };

export const content: GuideContent = {
  intro:
    "Takeout writes your YouTube history as one record for each thing you did. In `watch-history.json` the records are a list of objects. In the default format they are blocks on an HTML page, with the same fields. The names below are Google's own. What each one holds comes from a real export we counted in November 2026: 22,812 entries from an account set to Portuguese. Where that export had no example of something, this page says so.",
  answer: [
    "`title` begins with “Watched” for a video. Anything else is not a view.",
    "`titleUrl` has the video ID, `subtitles[0].name` the channel and `time` the moment you opened it.",
    "There is no watch time, no video length, no device and no place.",
  ],
  sections: [
    {
      heading: "One entry, piece by piece",
      body: ["Google's schema says the fields change with the service and the action, so an entry can lack some of them. A normal view looks like this:"],
      figure: "annotated-entry",
      sources: [SCHEMA],
    },
    {
      heading: "What each field held in a real export",
      body: ["Counted over the 22,812 entries:"],
      list: [
        "`header`: the product. “YouTube”, or “YouTube Music” for what was played there, 2,733 times.",
        "`title`: a verb and the title. “Watched” 22,422 times, “Viewed” 389 times for community posts, and one “Used Shorts creation tools”. The verb was in English although the account was in Portuguese. In HTML a no-break space follows it, so code that strips “Watched ” with an ordinary space finds nothing.",
        "`titleUrl`: the link. A video on youtube.com or music.youtube.com, or a `/post/` address for a community post. No separate field has the video ID.",
        "`subtitles`: the channel, as a name and an address. It was missing on 328 views of videos that are still online, and on every ad.",
        "`time`: when it happened. In JSON it is an ISO 8601 timestamp such as `2023-08-23T03:49:28.734Z`, the example in Google's schema. In HTML it is a date in the account's language, such as `16 de nov. de 2026, 20:55:06 BRT`.",
        "`products`: “YouTube” on every entry, the YouTube Music ones included.",
        "`details`: only on ads, where it says “From Google Ads”. 103 entries had it.",
        "`activityControls`: the account setting that saved the entry. It said “YouTube watch history” on all 22,812, community posts included, so it does not tell you that something is a video.",
      ],
      sources: [SCHEMA],
    },
    {
      heading: "What is not in the file",
      body: [
        "How long you watched. There is no duration and no video length, so nobody can work it out from this file. A tool that shows you hours has multiplied your number of videos by an average it picked. If you watch a lot of Shorts, or a lot of three-hour streams, that average is far off.",
        "Your device and where you were. Neither is on these entries.",
        "Comments, subscriptions and playlists. They are in the same .zip, as CSV files in other folders.",
      ],
    },
    {
      heading: "Entries without a channel, and removed videos",
      body: [
        "You would expect a missing channel to mean a removed video. In the export we counted it did not: 328 views had a working link and a title, and no channel.",
        "A video taken down after you watched it can lose its link as well. That export had no such entry, so we cannot show you one. The analyzer here counts every entry that begins with “Watched”, link or no link. A view with no channel stays in the totals and out of the channel ranking, and a line under the ranking says how many there are.",
      ],
    },
    {
      heading: "Getting the video ID out",
      body: [
        "Read `titleUrl` as an address: `new URL(entry.titleUrl).searchParams.get(\"v\")`. All 22,422 watch links in our export had `v` and nothing else, so splitting at `v=` would have worked there. Reading it as an address keeps working if a link comes with a second parameter.",
        "Count the different IDs and you have the number of different videos. YouTube and YouTube Music use the same ID for the same video.",
      ],
    },
    {
      heading: "Reading the time",
      body: [
        "In JSON there is one way to read it, because the time zone is written in it.",
        "In HTML there is only an abbreviation, in the language of the account, and some of those are ambiguous: IST is India, Ireland and Israel. The analyzer here reads HTML dates in English and Portuguese as the local time of your browser and ignores the abbreviation. That is right as long as your browser is in the zone the file was made for. A date in another language, or written only in numbers, may not be read. Its entry is then left out, and the page says how many were.",
        "With JSON, every view is placed in the time zone your browser has today. With HTML, it keeps the hour that is written. Either way, a month abroad shows up at the wrong hours.",
      ],
    },
    {
      heading: "Finding the file in the .zip",
      body: [
        "It is in the YouTube folder, in `history`, as `watch-history.json` or `watch-history.html`. An account in another language gets translated names. Ours was `YouTube e YouTube Music/histórico/histórico-de-visualização.html`.",
        "You do not have to look for it. The analyzer takes the .zip or .tgz and gives every file in it a score, first by its name and then by how it begins, and opens the best one. That is how it found the Portuguese file in a 41 MB archive, between uploaded videos and CSV files.",
      ],
      figure: "inside-the-zip",
    },
    {
      heading: "Three checks before you trust a chart",
      body: ["They take less than a minute."],
      list: [
        "The size. The history is only text: 24 MB for 22,812 entries in HTML, about 1 KB each. A file of a few kilobytes has no history in it.",
        "The first date. If it is much later than the day you started using the account, something cut the beginning off, often [auto-delete](/guides/pause-delete-youtube-history/).",
        "The views with no channel. They were 1.5% in our export. If almost every view has none, the reading went wrong, not your history.",
      ],
    },
  ],
};
