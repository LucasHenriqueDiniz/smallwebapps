import type { GuideContent } from "./types";

const TAKEOUT_HELP = {
  label: "Google Account Help, How to download your Google data",
  href: "https://support.google.com/accounts/answer/3024190?hl=en",
};

export const content: GuideContent = {
  intro:
    "Your watch history comes out through Google Takeout, the page where Google gives you a copy of what is in your account. We followed these steps in English on 15 November 2026. If a button has a different name on your screen, take the closest one and [tell us](/contact/).",
  points: [
    "Open [takeout.google.com](https://takeout.google.com/), signed in to the account you watch YouTube with. Check the picture in the corner: Takeout exports whichever account is signed in.",
    "Click “Deselect all”, then scroll to the end of the list and tick “YouTube and YouTube Music”.",
    "Choose JSON if your account is in a language other than English or Portuguese. Click “Multiple formats”, scroll down to “history” and change HTML to JSON. Otherwise leave it as it is.",
    "Leave out your uploads. Click “All YouTube data included” and untick everything but the history. The file gets smaller and is ready sooner.",
    "Click “Next step”. Keep the download link by email, a single export and the .zip file type, then create the export.",
    "Wait for Google's email. Most people get it the same day; it can take a few days.",
    "Download the .zip from the link in the email. The link works for about 7 days and 5 downloads.",
    "Drop the .zip in the [YouTube Watch History Analyzer](/apps/tubetrace/), without unzipping it. Your browser reads it, and nothing is uploaded.",
  ],
  sections: [
    {
      heading: "What is in the .zip",
      body: [
        "If you need the history file itself, it is in the `history` folder. In another language the names are translated: a Portuguese account gets `histórico/histórico-de-visualização.html`.",
      ],
      figure: "inside-the-zip",
    },
    {
      heading: "When the export does not work",
      body: [],
      list: [
        "The link stopped working. It is past its 7 days or its 5 downloads. Ask for a new export.",
        "YouTube is not on the list. On a work or school account the administrator decides what can be exported.",
        "The email does not come. If the account is in Google's Advanced Protection Program, Google holds the file for two days on purpose.",
        "Part of the history is missing. Videos you watched with history turned off were never written down. [Pausing and deleting](/guides/pause-delete-youtube-history/) shows how to tell what happened.",
        "It is the wrong history. Another account was signed in. Switch and start again.",
        "You got several files. Google splits an export that is larger than the size you chose. Leave your uploads out and it fits in one.",
        "You only have a phone. The analyzer opens the .zip there too, but a very large one can be too much for its memory.",
      ],
      sources: [TAKEOUT_HELP, { label: "YouTube Help, View, delete, or turn on or off watch history", href: "https://support.google.com/youtube/answer/95725?hl=en" }],
    },
  ],
};
