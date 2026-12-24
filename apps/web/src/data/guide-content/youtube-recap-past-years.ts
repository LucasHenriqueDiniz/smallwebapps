import type { GuideContent } from "./types";

const HELP = { label: "YouTube Help, Find & share your YouTube Recap", href: "https://support.google.com/youtube/answer/16723638?hl=en" };
const SHARE_POST = {
  label: "YouTube Official Blog, How to find, share and save your YouTube Recap (3 Dec 2025)",
  href: "https://blog.youtube/news-and-events/how-to-find-share-and-save-your-youtube-recap/",
};

export const content: GuideContent = {
  intro:
    "YouTube announced Recap in December 2025, and its help page says every Recap is deleted when its year ends. So there is nothing official to open for 2024, for 2023 or for any year before. What is left is the list a recap gets made from: every video you opened, with the date and the time. It stays in your Google account until you delete it, and Google sends you a copy if you ask.",
  answer: [
    "YouTube has no Recap to show you for a past year.",
    "Ask Google for your watch history at takeout.google.com. Most people get the file the same day.",
    "Drop the .zip in the [watch history analyzer](/apps/tubetrace/), pick 2024 or any other year, and save its cards as images.",
  ],
  sections: [
    {
      heading: "What YouTube's own Recap is, and how long it lasts",
      body: [
        "Recap is a set of up to 12 cards: your top channels, your interests, how your viewing changed over the year, a personality type, and your top artists and songs. YouTube announced it on 2 December 2025. North America had it that day and the rest of the world during that week.",
        "It leaves out the end of the year. For 2025, the help page asked for enough watch history from January through late October, so a video you opened in November is not in it.",
        "And it goes away. The help page says you cannot refresh or edit a Recap, that a deleted one cannot be seen again, and that all of them are deleted after the end of the year. YouTube's blog says the You tab shows it until then, and tells you to download the cards you want to keep.",
        "These are the rules for the 2025 Recap. YouTube can change them for the next one, so read the help page before you count on any of them.",
      ],
      figure: "recap-window",
      sources: [{ label: "YouTube Official Blog, Introducing YouTube Recap (2 Dec 2025)", href: "https://blog.youtube/news-and-events/youtube-recap-2025/" }, HELP, SHARE_POST],
    },
    {
      heading: "Why your Recap may not show",
      body: ["If you opened the app in December and found no Recap, YouTube's help page and blog give these reasons:"],
      list: [
        "There was not enough watch history in the months it counts. History that was paused, or removed by auto-delete, does not count.",
        "You are under 13, or under the minimum age in your country.",
        "The account is a supervised account or a child's account. Delegate users on a Brand Account do not get one either.",
        "You were not signed in, or you were signed in to an account other than the one you watch with.",
        "Recap is not offered where you live.",
      ],
      sources: [HELP, SHARE_POST],
    },
    {
      heading: "Which of those a Takeout file can fix",
      body: [
        "Too little history between January and October: yes. The file has every view YouTube recorded, in any month, so a recap made from it runs from 1 January to 31 December.",
        "The wrong account: yes. Takeout exports the account you are signed in to, so sign in to the one you watch with before you ask for the file.",
        "Paused or auto-deleted history: no. A paused month was never written down, and auto-delete takes entries out of the account, so the export does not have them either. [Pausing and deleting history](/guides/pause-delete-youtube-history/) shows what each one looks like in the file.",
        "Age, account type and country decide who YouTube shows a Recap to. Whether an account like that can export its history is another question, and we have not tested it.",
      ],
    },
    {
      heading: "Rebuild a recap for any year",
      body: ["You need the file from Google and the [analyzer on this site](/apps/tubetrace/), which reads it in your browser tab. The file is not uploaded."],
      steps: [
        "Go to [takeout.google.com](https://takeout.google.com/), click “Deselect all”, then tick only “YouTube and YouTube Music”. The default format works. If your account is in a language other than English or Portuguese, set the history to JSON. [This guide](/guides/how-to-export-youtube-watch-history/) goes through every screen.",
        "When Google's email arrives, download the .zip. Leave it zipped.",
        "Open the [analyzer](/apps/tubetrace/) and drop the .zip on it. If you did unzip it, drop the `watch-history.json` or `watch-history.html` you find inside.",
        "Pick a year at the top. You get nine cards: the number of videos you opened, your channel of the year, the top five, the first video, the one you opened again and again, your hour, your longest sitting, the channels that were new to you, and every day of the year. The busiest month and weekday are right under them.",
        "Each card has a button that saves it as an image, or opens the share menu on a phone. Some cards name a video you watched, so look before you post. The covers are drawings until you press “Show video covers”; the real ones come from YouTube.",
      ],
      figure: "entry-to-card",
    },
    {
      heading: "What a Takeout recap can and cannot tell you",
      body: [
        "Each line of the file says that you opened a video, which one, from which channel, and when. Anything you can work out by counting those lines is in the recap. Anything else is not.",
        "Hours are the thing people miss most. The file says when a video was opened and stays silent on how long it played, so a tool that shows you hours has multiplied your views by an average it made up. The analyzer shows counts only.",
        "Interests and personality types are not there either. YouTube does not publish how it assigns them, and the file has no topic labels.",
        "The counts follow three rules. Ads are left out. YouTube and YouTube Music are counted together. A removed video still counts as a view, but no channel gets it, because the file no longer names one. [Why watch counts differ](/guides/why-youtube-watch-counts-differ/) explains each rule with numbers from a real export.",
      ],
      figure: "can-and-cannot",
    },
    {
      heading: "All-time numbers",
      body: [
        "Pick “Every year” instead of a single one and the same page counts the whole file, from the first video in it to the last. The export goes back to the start of your account, unless you paused or deleted part of your history.",
        "It answers in videos. If another tool gives you a lifetime total in hours from this same file, that total is a guess.",
      ],
    },
  ],
};
