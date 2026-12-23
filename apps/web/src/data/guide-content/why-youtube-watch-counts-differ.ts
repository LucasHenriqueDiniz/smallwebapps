import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro:
    "Give the same Takeout file to two tools and you can get two totals, sometimes thousands apart. Usually neither one is broken. They disagree about what counts as a video you watched, and few of them say what they decided. This page shows the decisions, with the numbers from a real export.",
  answer: [
    "The number of lines in the file is always too high. Some lines are not videos.",
    "The number of views leaves out posts, searches and ads. That is what the [analyzer](/apps/tubetrace/) here shows.",
    "The number of different videos is lower again, because you open some of them more than once.",
  ],
  sections: [
    {
      heading: "One real file, three totals",
      body: ["We counted a Takeout export of 22,812 entries in November 2026. This is what was left after each step:"],
      figure: "count-funnel",
    },
    {
      heading: "What is in the file besides videos",
      body: [
        "Community posts. Takeout writes down every post you opened, with the same setting on it as your videos, “YouTube watch history”. The only sign is in the title, which begins with “Viewed” and not “Watched”. A tool that trusts the setting counts each one as a video. There were 389 in our export.",
        "Ads. An ad that played as a video is in the list like any other, with “From Google Ads” in its details. There were 101.",
        "Searches, if your file is a `MyActivity.json`. That one mixes everything you did in one list. A search begins with “Searched for” and links to a page of results.",
        "The analyzer here keeps an entry when its title begins with “Watched” or its link goes to a video, and then drops the ads. YouTube and YouTube Music count together.",
      ],
    },
    {
      heading: "Views that have no channel",
      body: [
        "Some views are in the file without the name of the channel. Removed videos are one reason. They are not the only one: in our export, 328 views of videos that are still online had no channel either.",
        "Tools handle them in three ways. Some drop them, and the total goes down. Some put them all under an invented channel, and that channel climbs the ranking. We count them in the total and leave them out of the ranking, and a line under it says how many there are.",
        "You cannot get that number by adding up the channels on the screen. The list starts with your top eight, so the sum is also missing everyone below them.",
      ],
    },
    {
      heading: "Views and videos are two different questions",
      body: [
        "Watch a video three times and the file has three entries. So “videos opened” and “different videos” are both right, and a tool should say which one it shows you. Here you get both, next to each other.",
        "Shorts are entries like any other. An evening of swiping can put a hundred of them in the file, and they count as much as a hundred films. That is one more reason not to believe a tool that turns this number into hours.",
      ],
    },
    {
      heading: "How to check a total yourself",
      body: [
        "Open `watch-history.json` in a text editor that can count matches, and search for `\"Watched`, with the quotation mark. That is the number of videos with the ads in it. Search for `From Google Ads` and take that number away.",
        "If a tool's total is close to the result, it filtered the file. If it is far higher, it counted things that are not videos.",
      ],
    },
    {
      heading: "Why a newer export can be smaller",
      body: ["Two exports from the same account, months apart, do not match either. What changed tells you why:"],
      list: [
        "The total grew. You kept watching.",
        "The beginning moved forward. Auto-delete is on, and removes what is older than the period you chose.",
        "A stretch in the middle is gone. Somebody deleted it.",
        "Nothing was added since a certain day. The history is paused.",
      ],
    },
    {
      heading: "Which number to use",
      body: [
        "How often do I open YouTube videos? The views, without posts and ads.",
        "How many different videos have I seen? The different videos.",
        "How much time did I spend? This file cannot answer that. It says when you opened each video and never when you stopped.",
      ],
    },
  ],
};
