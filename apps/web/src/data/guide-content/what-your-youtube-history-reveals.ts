import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro:
    "Your watch history is a list of videos with the exact minute you opened each one. That is enough to work out when you sleep, what you are worried about and roughly who you are. This page shows what can be read from the file, so you can decide who gets to see it.",
  answer: [
    "The times alone show your routine: when you wake up, when you work, when you cannot sleep.",
    "The channels show the rest, including things you never told anyone.",
    "Taking your name off does not make it anonymous.",
  ],
  sections: [
    {
      heading: "Your routine",
      body: [
        "Put every view on a clock and a pattern appears. There is an hour when the videos start and an hour when they stop, a different one on weekends, and a gap where you work.",
        "Changes show too. Two weeks with nothing look like a holiday or an illness. Videos at three in the morning for eight months look like a baby. In the example below, which is invented, that is exactly what they are.",
      ],
      figure: "example-clock",
    },
    {
      heading: "What you are going through",
      body: [
        "Titles and channels say what you were thinking about. A symptom, before the diagnosis. A course in something that is not your job yet. A language, just before a move. A religion, a party, a pregnancy, a loss.",
        "Privacy laws give extra protection to health, religion, politics and sexual life. A watch history can point at all four without naming any of them. It takes no special skill to see it: twenty videos from one channel in two days are plain to anyone who scrolls.",
        "There is one thing the file does not say. It shows that you opened a video, not that you watched it to the end, liked it or agreed with it.",
      ],
    },
    {
      heading: "Why it is not anonymous without your name",
      body: [
        "The file has no name, no email and no account number in it. It still points at one person, because nobody else watched the same videos at the same times. A local news channel gives the region. A university's channel gives the university. A hobby with two thousand followers leaves very few people to choose from.",
        "Researchers showed how little it takes with another kind of viewing record. In 2006, Arvind Narayanan and Vitaly Shmatikov looked at film ratings that Netflix had published without names. With eight ratings, two of them allowed to be wrong, and dates up to two weeks off, 99% of the people in the data could be picked out.",
      ],
      sources: [{ label: "Narayanan and Shmatikov, How To Break Anonymity of the Netflix Prize Dataset", href: "https://arxiv.org/abs/cs/0610105" }],
    },
    {
      heading: "Before you upload it anywhere",
      body: [
        "On your computer there is one copy, and it is yours. Once it is uploaded there is another one, and you no longer decide what happens to it. It can stay in a backup after you delete it. The company can be sold, or broken into. Its privacy policy can change.",
        "The [analyzer](/apps/tubetrace/) here reads the file in your browser tab, and the site has no server that could receive it. [Check that yourself](/guides/privacy-first-file-tools-local-processing/), with this tool or with any other: open the Network tab of your browser and look for a request with your file in it.",
        "One thing does go out, if you ask for it. With “Show video covers” on, your browser gets the covers from YouTube, and YouTube sees which ones. It has your history already, but the choice is yours, and it starts switched off.",
      ],
    },
    {
      heading: "Where the file ends up by accident",
      body: ["The usual leak is a copy that somebody forgot. After you use the file, look in these places:"],
      list: [
        "Your downloads folder, above all on a computer you share, sell or send for repair.",
        "The cloud, if that folder is synced to it.",
        "Your backups, which keep a copy after you delete the original.",
        "A work computer, where the IT team can have access.",
      ],
    },
    {
      heading: "What is safe to post",
      body: [
        "Numbers are: how many videos, how many days, your busiest hour.",
        "Channels say more than people expect. Five of them can give away your politics or your health. Read the list once as if you were your boss, or your aunt.",
        "Titles say the most. Three of the nine cards the analyzer makes show videos: the first of the year, the one you opened most and the longest sitting. Look at them twice before you send them.",
      ],
    },
  ],
};
