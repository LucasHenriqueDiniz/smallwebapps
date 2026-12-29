import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro:
    "Give the same Takeout file to two tools and you can get two totals, sometimes thousands apart. Usually neither one is broken. They disagree about what counts as a video you watched, and few of them say what they decided.",
  answer: [
    "The number of lines in the file is always too high. Some lines are not videos.",
    "The number of views leaves out posts, searches and ads. That is what the [analyzer](/apps/tubetrace/) here shows.",
    "The number of different videos is lower again, because you open some of them more than once.",
  ],
  sections: [
    {
      heading: "One real file, three totals",
      body: [],
      figure: "count-funnel",
    },
    {
      heading: "What is in the file besides videos",
      body: [],
      list: [
        "Community posts. They carry the same “YouTube watch history” setting as your videos. Only the title gives them away: it begins with “Viewed” and not “Watched”.",
        "Ads that played as a video. They have “From Google Ads” in their details.",
        "Searches, if your file is a `MyActivity.json`, which mixes everything you did. They begin with “Searched for”.",
      ],
    },
    {
      heading: "How the analyzer here counts",
      body: [
        "It keeps an entry when its title begins with “Watched” or its link goes to a video, and then drops the ads. YouTube and YouTube Music count together, and a Short counts as much as a film.",
        "Some views have no channel in the file, and not only those of removed videos: our export had 328, for videos that are still online. They stay in the total and out of the channel ranking, and a line under the ranking says how many there are. Other tools drop them, or put them all under an invented channel.",
      ],
    },
    {
      heading: "How to check a total yourself",
      body: [
        "Open `watch-history.json` in a text editor that counts matches and search for `\"Watched`, with the quotation mark. Then search for `From Google Ads` and take that number away. If a tool shows far more than that, it counted things that are not videos.",
      ],
    },
    {
      heading: "Why a newer export can be smaller",
      body: [
        "If the beginning moved forward, auto-delete is on. If a stretch in the middle is gone, somebody deleted it. [Pausing and deleting history](/guides/pause-delete-youtube-history/) shows what each one looks like.",
      ],
    },
  ],
};
