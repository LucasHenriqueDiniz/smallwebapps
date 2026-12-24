import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro:
    "Most sites that convert, compress or read a file ask you to upload it. The work is done on their computer and the result comes back. A tool that runs in your browser does the same work on your own device, and the file never leaves it. Both kinds of site can say “we respect your privacy”. This page shows how to tell which one you are on.",
  answer: [
    "If the tool still works with the internet off, your file is not going anywhere.",
    "If it needs the internet, open the browser's Network tab and look for a request as large as your file.",
    "A sentence on the page proves nothing. These two checks do.",
  ],
  points: [
    "Open the tool's page and then the developer tools: F12 on most computers, or Option, Command and I on a Mac. Go to the Network tab.",
    "Drop a file on the tool and let it finish. Use a file you do not mind losing, a few megabytes large, so an upload would stand out.",
    "Look at the requests that appeared. An upload is a POST or a PUT, and its size is close to your file's. Fonts, scripts and visit counters are small and come with the page.",
    "Turn off the Wi-Fi with the page still open and try another file. If the tool finishes, the work happened on your device.",
  ],
  sections: [
    {
      heading: "What the Network tab shows",
      body: ["First, a tool that works on your device. Then one that uploads. These lists are drawn, not recorded, but yours will look like one of them."],
      figure: "network-tab",
    },
    {
      heading: "What happens to the file on your device",
      body: [
        "You choose the file, and the browser lets the page read that one and no other. A page cannot look through your folders. The code reads it into the memory of the tab, does its work there and shows you the result or saves it to your downloads.",
        "Close the tab and that memory is gone. There was no second copy, so there is nothing to delete and nothing to steal from a server.",
      ],
    },
    {
      heading: "What still goes over the internet",
      body: [
        "A page that works on your device is still a page. It loads its code, its fonts and often a visit counter or ads, and those requests tell the other side your IP address and your browser. What matters is whether your file is in one of them.",
        "Here is what goes out on this site. Every page loads fonts from Google, counts the visit with Cloudflare, and on some pages loads Google's ad code, which waits for your permission. The three tools that read text in pictures download their recognition engine from a public server the first time. The YouTube tool downloads the pictures of its example from YouTube when you open it or accept cookies, and the covers of your own videos only if you ask. The [privacy policy](/privacy/) lists all of it. Your file is in none of it.",
      ],
    },
    {
      heading: "“We delete your files after an hour”",
      body: [
        "That may be true. You have no way to check it. For that hour the file was on somebody else's computer, where it could be copied, logged or put in a backup.",
        "It is not always a reason to refuse. For a file that is public anyway, it does not matter. For a tax form, a passport, a medical exam or a client's contract, use something you can check.",
      ],
    },
    {
      heading: "When uploading is the better choice",
      body: [
        "Your device does the work, so its memory is the limit. A long video, a file of several gigabytes or a few hundred files in one go can be too much for a tab, above all on a phone. The tools here say on their pages where they stop: the YouTube analyzer, for example, refuses archives over 300 MB.",
        "Some work needs a large machine, or a program too big to send to your browser. Then the question is no longer whether to upload but to whom.",
      ],
    },
    {
      heading: "Extensions and programs",
      body: [
        "A browser extension or an installed program can also say it works on your device. The Network tab of the page does not show what an extension sends. Turning the internet off still works as a check for both.",
        "An extension that asks to read the data on every site can see much more than one file. Take a page over an extension when both do the job.",
      ],
    },
    {
      heading: "At work",
      body: [
        "Many companies forbid sending internal documents to sites they have not approved, even for a minute. A tool that never sends them does not break that rule. Yours may have other rules about tools, so ask if you are not sure.",
      ],
    },
  ],
};
