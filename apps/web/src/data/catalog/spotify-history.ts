import type { AppDefinition } from "@smallwebapps/data";

export const spotifyHistory: AppDefinition = {
  slug: "spotify-history",
  name: "Spotify History",
  category: "Music / Data",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Every year of your listening, from the file Spotify sends you.",
  longDescription:
    "Spotify sends you a list of what you played, if you ask. Open it here for your top artists, songs and albums of any year, your hours by month and by time of day, and a picture of a year to keep.",
  appUrl: "/apps/spotify-history/",
  landingUrl: "/apps/spotify-history/",
  tags: ["spotify", "listening history", "streaming history", "my_spotify_data", "top songs"],
  features: [
    "Every year in your file, or all of them together",
    "Top artists, songs, albums and podcasts, by time or by plays",
    "Hours by month and by weekday and hour",
    "A picture of a year, saved as PNG",
    "Rankings and the whole history as CSV",
  ],
  faq: [
    { question: "Which file do I need?", answer: "Spotify offers two. Extended streaming history covers the whole life of your account. Account data covers the past year, with less detail. Both open here, together too, and a play that is in both counts once." },
    { question: "How long does Spotify take?", answer: "It depends on Spotify. It sends an email when the file is ready, and you download it from there." },
    { question: "What counts as a play?", answer: "At least 30 seconds, which is Spotify's own rule for counting a stream. Minutes and hours count everything that was played, however short." },
    { question: "Why are some of my plays not in the rankings?", answer: "Private sessions are left out until you tick the box. Videos are counted apart. A line with no title in the file adds its time and nothing else." },
    { question: "Why is this different from the summary Spotify showed me?", answer: "This page counts the lines of your file by the rules above, on your own calendar. A summary made by Spotify can use another period and other rules." },
  ],
  content: {
    howToUse: [
      "Sign in at spotify.com/account/privacy and find Download your data.",
      "Ask for Extended streaming history to get every year. Account data has the past year only.",
      "Wait for Spotify's email, then download the zip from it.",
      "Drop the zip here. If you unpacked it, pick all the .json files together.",
    ],
    limitations: [
      "The short export has no albums, does not mark private sessions, and cannot tell what was skipped.",
      "Dates and hours are on this device's time zone, taken from when each play ended.",
      "First heard dates and artists left behind only know the files you add, so add all of them.",
      "There are no cover pictures.",
      "This site is not made by Spotify and has no connection with it.",
    ],
    privacy: "Your files are read in this tab and never sent, and nothing is asked from Spotify. The address, country and user name in the file are never shown or saved.",
  },
  seo: {
    title: "Spotify History Viewer: Top Songs of Every Year",
    description: "Open the streaming history Spotify sends you: top artists, songs and albums for every year, hours listened and a picture to save. The file stays in your browser.",
  },
};
