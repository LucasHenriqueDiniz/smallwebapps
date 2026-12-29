import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro:
    "Your watch history is a list of videos with the exact minute you opened each one. That is enough to work out when you sleep, what you are worried about and roughly who you are.",
  answer: [
    "The times alone show your routine: when you wake up, when you work, when you cannot sleep.",
    "The channels show the rest, including things you never told anyone.",
    "Taking your name off does not make it anonymous.",
  ],
  sections: [
    {
      heading: "Your routine",
      body: [
        "Put every view on a clock and a pattern appears: the hour the videos start, the hour they stop, a gap where you work. Two weeks with nothing look like a holiday or an illness. Videos at three in the morning for eight months look like a baby, which is what they are in this invented example.",
      ],
      figure: "example-clock",
    },
    {
      heading: "What you are going through",
      body: [
        "Twenty videos about one symptom in two days say something, and so does a language course just before a move. A watch history can point at your health, religion or politics without naming them. It does not say that you watched a video to the end, liked it or agreed with it.",
      ],
    },
    {
      heading: "Why it is not anonymous without your name",
      body: [
        "Nobody else watched the same videos at the same times. A local news channel gives the region, a university's channel gives the university, and a hobby with two thousand followers leaves few people to choose from.",
        "In 2006 two researchers looked at film ratings Netflix had published without names. With eight ratings, two of them allowed to be wrong, and dates up to two weeks off, they could pick out 99% of the people in the data.",
      ],
      sources: [{ label: "Narayanan and Shmatikov, How To Break Anonymity of the Netflix Prize Dataset", href: "https://arxiv.org/abs/cs/0610105" }],
    },
    {
      heading: "Before you upload it anywhere",
      body: [
        "Once the file is uploaded there is a second copy, and you no longer decide what happens to it. The [analyzer](/apps/tubetrace/) here reads it in your browser tab, and [you can check that](/guides/privacy-first-file-tools-local-processing/) on this site or any other.",
        "One thing goes out if you ask for it. With “Show video covers” on, your browser gets the covers from YouTube, and YouTube sees which ones.",
        "When you are done, look at your downloads folder, above all on a computer you share.",
      ],
    },
    {
      heading: "What is safe to post",
      body: [
        "Numbers are: how many videos, how many days, your busiest hour. Channels say more than people expect, so read the list once as if you were your boss. Titles say the most. Three of the nine cards the analyzer makes show them: the first video of the year, the one you opened most and the longest sitting.",
      ],
    },
  ],
};
