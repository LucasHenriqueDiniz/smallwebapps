import type { GuideContent } from "./types";

const TAKEOUT_HELP = {
  label: "Google Account Help, How to download your Google data",
  href: "https://support.google.com/accounts/answer/3024190?hl=en",
};

export const content: GuideContent = {
  intro:
    "YouTube has no download button for your watch history. It comes out through Google Takeout, the page where Google hands you a copy of what is in your account. We followed the steps below on takeout.google.com, in English, on 15 November 2026. Google renames a button now and then. If a label on your screen is different, take the closest one, and [tell us](/contact/) so we can fix this page.",
  answer: [
    "Open [takeout.google.com](https://takeout.google.com/) and tick only YouTube and YouTube Music.",
    "Create the export and wait for the email. Most people get it the same day.",
    "Drop the .zip in the [analyzer](/apps/tubetrace/) without unzipping it.",
  ],
  points: [
    "Open [takeout.google.com](https://takeout.google.com/), signed in to the account you watch YouTube with. Takeout exports whichever account is signed in, so look at the picture in the corner first. The page opens on step 1, “Select data to include”, with every product ticked.",
    "Click “Deselect all”, then scroll to the end of the list and tick “YouTube and YouTube Music”. The counter at the top now says how many products are selected, for example “1 of 65 selected”.",
    "Choose JSON if you need it. Under YouTube and YouTube Music, click “Multiple formats”, scroll down to “history” and change it from HTML to JSON. You need this only if your account is in a language other than English or Portuguese, or if you want to work on the file yourself.",
    "Leave out your uploads. Click “All YouTube data included” and untick everything but the history. The file gets smaller, and a smaller one is ready sooner.",
    "Click “Next step” and pick how the file reaches you. Keep a download link by email, a single export and the .zip file type, then create the export.",
    "Wait for Google's email. It can take from a few minutes to a few days.",
    "Download the .zip from the link in the email. The link works for about 7 days and 5 downloads.",
    "Drop the .zip in the [YouTube Watch History Analyzer](/apps/tubetrace/). It finds the history inside, whatever the file is called in your language, and reads it in your browser tab. Nothing is uploaded.",
  ],
  sections: [
    {
      heading: "What is in the .zip",
      body: [
        "One folder for YouTube, and inside it a folder called `history` with your watch history in it. If you left the uploads ticked, your own videos are in there too, and they are what makes some exports huge.",
        "The folder names follow the language of the account. An account set to Portuguese gets `YouTube e YouTube Music/histórico/histórico-de-visualização.html`.",
      ],
      figure: "inside-the-zip",
    },
    {
      heading: "JSON or HTML",
      body: [
        "Takeout sends the history as HTML unless you change it. For the analyzer on this site either one works. In November 2026 we checked it on a real HTML export from an account set to Portuguese: 22,812 entries, and its yearly counts matched a count made separately.",
        "Pick JSON if your account is in another language, or if you want to process the file yourself. JSON writes the date in one fixed way. HTML writes it in the language of your account. [JSON or HTML](/guides/youtube-takeout-json-vs-html/) shows the two side by side.",
      ],
    },
    {
      heading: "How long it takes, and how long it lasts",
      body: [
        "Google says from a few minutes to a few days, depending on how much is in the account, and that most people get the link the same day.",
        "The file expires in about 7 days and can be downloaded 5 times. After that you ask for a new one. If it is larger than the size you chose, Google splits it into several files.",
      ],
      sources: [TAKEOUT_HELP],
    },
    {
      heading: "When the export does not work",
      body: ["The cases we know of, and what to do in each:"],
      list: [
        "The link stopped working. The file is past its 7 days or its 5 downloads. Ask for a new export.",
        "It is a work or school account. Its administrator decides which products can be exported, and YouTube may be off. Ask the administrator, or use a personal account.",
        "The account is in Google's Advanced Protection Program. Google holds the file for two days on purpose.",
        "The history is shorter than you expected. Videos you watched with history turned off were never written down, so they are not in the file, and nothing can bring them back.",
        "It is somebody else's history, or your other one. The wrong account was signed in. Switch to the one you watch with and start again.",
      ],
      sources: [TAKEOUT_HELP, { label: "YouTube Help, View, delete, or turn on or off watch history", href: "https://support.google.com/youtube/answer/95725?hl=en" }],
    },
    {
      heading: "On a phone",
      body: ["Google recommends downloading and opening these exports on a computer. If you only have a phone, the analyzer opens the .zip there too: pick it from your downloads. A very large file can be too much for the phone's memory, so leave your uploads out of the export."],
      sources: [TAKEOUT_HELP],
    },
  ],
};
