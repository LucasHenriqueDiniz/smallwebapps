import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro:
    "Most sites that convert, compress or read a file ask you to upload it. A tool that runs in your browser does the same work on your own device, and the file never leaves it. Both kinds of site can say “we respect your privacy”. This page shows how to tell which one you are on.",
  answer: [
    "If the tool still works with the internet off, your file is not going anywhere.",
    "If it needs the internet, open the browser's Network tab and look for a request as large as your file.",
  ],
  points: [
    "Open the tool's page and then the developer tools: F12 on most computers, or Option, Command and I on a Mac. Go to the Network tab.",
    "Drop a file on the tool and let it finish. Use one you do not mind losing, a few megabytes large, so an upload would stand out.",
    "Look at the requests that appeared. An upload is a POST or a PUT, and its size is close to your file's.",
    "Turn off the Wi-Fi with the page still open and try another file. If the tool finishes, the work happened on your device.",
  ],
  sections: [
    {
      heading: "What the Network tab shows",
      body: ["These lists are drawn, not recorded, but yours will look like one of them."],
      figure: "network-tab",
    },
    {
      heading: "What happens to the file on your device",
      body: [
        "The browser lets the page read the file you chose and no other. The code works on it in the memory of the tab. Close the tab and that memory is gone.",
      ],
    },
    {
      heading: "What still goes over the internet",
      body: [
        "A page that works on your device still loads its code, its fonts and often a visit counter or ads. Those requests give the other side your IP address and your browser. What matters is whether your file is in one of them.",
        "On this site the fonts come from Google, Cloudflare counts the visit, and Google's ad code waits for your permission. The three tools that read text in pictures download their recognition engine the first time. The YouTube tool downloads the pictures of its example from YouTube when you open it or accept cookies, and the covers of your own videos only if you ask. The [privacy policy](/privacy/) lists all of it.",
      ],
    },
    {
      heading: "“We delete your files after an hour”",
      body: [
        "That may be true. You have no way to check it. For a file that is public anyway it does not matter. For a tax form, a passport or a client's contract, use something you can check.",
      ],
    },
    {
      heading: "When uploading is the better choice",
      body: [
        "Your device does the work, so its memory is the limit. A long video or a file of several gigabytes can be too much for a tab, above all on a phone. The tools here say on their pages where they stop.",
      ],
    },
  ],
};
