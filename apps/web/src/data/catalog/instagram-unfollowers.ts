import type { AppDefinition } from "@smallwebapps/data";

export const instagramUnfollowers: AppDefinition = {
  slug: "instagram-unfollowers",
  name: "Who Doesn't Follow You Back on Instagram",
  category: "Social / Data",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Reads the export Instagram gives you. No login and no password.",
  longDescription:
    "Apps that count unfollowers ask you to log in through them, and that can get an account locked. Instagram already gives you both lists in its own export. Drop that zip here and see who does not follow you back, who you do not follow back, and who left since your last export.",
  appUrl: "/apps/instagram-unfollowers/",
  landingUrl: "/apps/instagram-unfollowers/",
  tags: ["instagram", "unfollowers", "followers", "who unfollowed me", "export"],
  features: [
    "Never asks for your Instagram password",
    "Everybody in the list, with no limit",
    "Search, sort by date, copy the names or save a CSV",
    "Compares two exports to show who left and who is new",
    "Shows follow requests that nobody answered",
  ],
  faq: [
    { question: "Can this get my account blocked?", answer: "No. The page never talks to Instagram. It reads a file you already have, and Instagram cannot tell that you opened it." },
    { question: "Can it show who unfollowed me without an older export?", answer: "No. An export is a picture of one day, and it does not say who left before it. Keep this zip, ask for another one next month, and add both here." },
    { question: "Somebody who follows me is in the wrong list. Why?", answer: "Most often the export covers only part of the time. Instagram offers a date range, and with anything but All time the older followers are missing. The page warns you when the file looks like that. Changes made after you asked for the export are not in it either." },
    { question: "Can it unfollow people for me?", answer: "No. Each name opens the profile on Instagram, and you decide there. Profiles you have opened turn grey in the list." },
    { question: "Does it work for somebody else's account?", answer: "No. Instagram gives the export only to the owner of the account." },
  ],
  content: {
    howToUse: [
      "In Instagram, open Settings, then Accounts Center, Your information and permissions, Export your information.",
      "Create an export to your device. Under Customize information keep only Followers and following. Set the date range to All time.",
      "Pick JSON or HTML as the format. Both work here.",
      "Wait for the email from Instagram and download the zip.",
      "Drop the zip here without opening it. If your Mac unpacked it, open the folder connections/followers_and_following and pick following.json together with every followers file.",
    ],
    limitations: [
      "Instagram decides how long the export takes. With only the follower lists it is often minutes, and it can be days.",
      "An account that changed its name counts as one that left and one that is new.",
      "Accounts that were deleted or blocked can still be in the export for a while.",
      "This site has no connection with Instagram or Meta.",
    ],
    privacy: "The zip is read in this tab. Your lists are not sent or saved, and they are gone when you close it.",
  },
  seo: {
    title: "Who Doesn't Follow Me Back on Instagram, No Login",
    description: "See who doesn't follow you back on Instagram from the export Instagram gives you. No login, no password, no limit. The file is read in your browser.",
  },
};
