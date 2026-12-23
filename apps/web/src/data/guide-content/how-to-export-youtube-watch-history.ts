import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro: "There is no download button for your watch history on youtube.com. The official route is Google Takeout, Google's export tool for every product on your account. The steps below were checked against takeout.google.com in English on 15 November 2026. Google renames buttons from time to time; if a label differs on your screen, look for the closest match, and tell us so we can fix this page.",
  points: [
    "Open takeout.google.com while signed in to the Google account you watch YouTube with. Takeout exports the account that is signed in, so check the avatar in the corner first. The page opens on step 1, \"Select data to include\", with every product ticked.",
    "Click \"Deselect all\", then scroll to the end of the list and tick \"YouTube and YouTube Music\". The counter at the top should now read 1 of the total, for example \"1 of 65 selected\".",
    "Optional: under YouTube and YouTube Music, click \"Multiple formats\". In the \"YouTube and YouTube Music options\" dialog, scroll down to \"history\" and change it from HTML, which is the default, to JSON. Click OK. Skip this if you only want the analyzer on this site: it reads the default HTML too.",
    "If you only want your history, click \"All YouTube data included\" and untick everything else. A smaller export is ready sooner, since Google says the time depends on how much data the account holds.",
    "Click \"Next step\". Step 2, \"Choose file type, frequency & destination\", decides how the archive reaches you. Keep a download link by email, a single export and the .zip file type, then create the export.",
    "Wait for Google's email. Most people get it the same day, and Google says it can take anything from a few minutes to a few days.",
    "Download the archive from the link in the email within about 7 days; Google allows 5 downloads per archive. You do not need to unpack it.",
    "Open the YouTube Watch History Analyzer on this site and drop the .zip in as it came, or the history file inside it, under YouTube and YouTube Music/history/. Those names follow your account's language (in Portuguese: YouTube e YouTube Music/histórico/), and the analyzer finds the file inside the .zip whatever it is called. The file is read in your browser tab and never uploaded. Pick a year to see its recap.",
  ],
  sections: [
    {
      heading: "JSON or HTML",
      body: [
        "Takeout sets the history format to HTML unless you change it, and describes that option as separate HTML files for your watch and search history. For the analyzer on this site either works. We checked it in November 2026 on a real HTML export from an account set to Portuguese: 22,812 entries, and its yearly counts matched an independent count. Choose JSON if your account is in a language other than English or Portuguese, or if you want to process the file yourself: it is structured data, and its timestamps carry their own time zone, while HTML dates are written in your account's language. The guide on Takeout JSON versus HTML goes through the difference.",
      ],
    },
    {
      heading: "How long it takes, and how long it lasts",
      body: [
        "Google says an export can take from a few minutes to a few days, depending on how much data is in the account, and that most people get the link the same day.",
        "The archive expires in about 7 days, and each archive can be downloaded 5 times. After that, request a new one. If the data is larger than the archive size you chose in step 2, Google splits it into several files.",
      ],
      sources: [
        {
          label: "Google Account Help, How to download your Google data",
          href: "https://support.google.com/accounts/answer/3024190?hl=en",
        },
      ],
    },
    {
      heading: "When the export does not work",
      body: [
        "These are the cases that come up most, each with what to do:",
      ],
      list: [
        "The link stopped working: the archive is past its 7 days or its 5 downloads. Request a new export.",
        "A work or school account: Google Workspace administrators decide which products their users can export, so YouTube may be missing or blocked. Ask the administrator, or export from a personal account.",
        "Advanced Protection Program: Google schedules the archive for two days after the request, on purpose.",
        "The history is shorter than you expected: videos watched while watch history was turned off are not in your history, so they are not in the export either. Nothing can recover them.",
        "The wrong history: you exported a different account. Sign in to the one you watch with and start again.",
      ],
      sources: [
        {
          label: "Google Account Help, How to download your Google data",
          href: "https://support.google.com/accounts/answer/3024190?hl=en",
        },
        {
          label: "YouTube Help, View, delete, or turn on or off watch history",
          href: "https://support.google.com/youtube/answer/95725?hl=en",
        },
      ],
    },
    {
      heading: "On a phone",
      body: [
        "You can request the export from any browser, but Google recommends downloading and viewing Takeout exports on a desktop computer rather than a mobile device. Do the download and the analysis there.",
      ],
      sources: [
        {
          label: "Google Account Help, How to download your Google data",
          href: "https://support.google.com/accounts/answer/3024190?hl=en",
        },
      ],
    },
  ],
};
