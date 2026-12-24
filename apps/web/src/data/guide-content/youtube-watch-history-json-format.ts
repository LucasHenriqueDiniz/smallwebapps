import type { GuideContent } from "./types";

const SCHEMA = { label: "Google for Developers, Data Portability API: My Activity schema reference", href: "https://developers.google.com/data-portability/schema-reference/my_activity" };

export const content: GuideContent = {
  intro:
    "`watch-history.json` is a list with one object for each thing you did on YouTube. The HTML version has the same fields. The numbers below come from a real export we counted in November 2026: 22,812 entries, from an account set to Portuguese.",
  answer: [
    "`title` begins with “Watched” for a video. Anything else is not a view.",
    "`titleUrl` has the video ID, `subtitles[0].name` the channel and `time` the moment you opened it.",
    "There is no watch time, no video length, no device and no place.",
  ],
  sections: [
    {
      heading: "One entry, piece by piece",
      body: [],
      figure: "annotated-entry",
      sources: [SCHEMA],
    },
    {
      heading: "What each field held in a real export",
      body: [],
      list: [
        "`header`: the product. “YouTube”, or “YouTube Music” for what was played there, 2,733 times.",
        "`title`: “Watched” 22,422 times, “Viewed” 389 times for community posts, and one “Used Shorts creation tools”. The verb was in English although the account was not. In HTML a no-break space follows it, so code that strips “Watched ” with an ordinary space finds nothing.",
        "`titleUrl`: a video on youtube.com or music.youtube.com, or a `/post/` address. A removed video can lose its link, although no entry in this export had.",
        "`subtitles`: the channel's name and address. It was missing on every ad, and on 328 views of videos that are still online, so a missing channel does not mean a removed video.",
        "`time`: an ISO 8601 timestamp in JSON, such as `2023-08-23T03:49:28.734Z`. In HTML it is a date in the account's language, such as `16 de nov. de 2026, 20:55:06 BRT`.",
        "`products`: “YouTube” on every entry, the YouTube Music ones included.",
        "`details`: only on ads, where it says “From Google Ads”. 103 entries had it.",
        "`activityControls`: “YouTube watch history” on every entry, community posts included, so it does not tell you that something is a video.",
      ],
      sources: [SCHEMA],
    },
    {
      heading: "What is not in the file",
      body: [
        "How long you watched, or how long the video is. A tool that shows you hours has multiplied your videos by an average it picked.",
        "Comments, subscriptions and playlists are in the same .zip, as CSV files in other folders.",
      ],
    },
    {
      heading: "Getting the video ID out",
      body: [
        "`new URL(entry.titleUrl).searchParams.get(\"v\")`. YouTube and YouTube Music use the same ID for the same video, so counting the different IDs gives you the number of different videos.",
      ],
    },
    {
      heading: "Reading the time",
      body: [
        "JSON times are in UTC. Convert them to a time zone before you group by day or hour, or the late evening lands on the wrong day.",
        "HTML has only an abbreviation, and some are ambiguous: IST is India, Ireland and Israel. The [analyzer](/apps/tubetrace/) here keeps the hour as written and ignores the abbreviation.",
      ],
    },
    {
      heading: "Finding the file in the .zip",
      body: ["It is in the YouTube folder, in `history`. In another language the names are translated. Ours was `YouTube e YouTube Music/histórico/histórico-de-visualização.html`."],
      figure: "inside-the-zip",
    },
  ],
};
