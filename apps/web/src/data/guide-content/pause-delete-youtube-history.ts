import type { GuideContent } from "./types";

export const content: GuideContent = {
  intro: "Pausing history, deleting it, and setting auto-delete are three different controls with three different effects, and all three eventually show up in your Takeout export as missing data. If you have ever analysed your own history and found a hole you could not explain, one of these is usually the reason. Here is what each control does and how it looks after the fact.",
  sections: [
    {
      heading: "Pausing stops recording, going forward only",
      body: [
        "When watch history is turned off, YouTube Help states that videos you watch while history is off will not show up in your history. That is a forward-looking switch: it prevents new entries and leaves everything already recorded intact.",
        "In a later export, a pause appears as a clean gap. There is no marker saying 'history was paused here' — the entries simply stop and later resume. That is genuinely ambiguous in your own data, because a two-week gap could equally be a holiday.",
        "If you intend to analyse your viewing over time, it is worth noting when you paused, because your export will not remember for you.",
      ],
    },
    {
      heading: "Deleting removes entries and affects recommendations",
      body: [
        "Deletion is retroactive. You can remove individual videos or clear a selected time range, and deleted entries are gone from the record that Takeout exports.",
        "Deletion also reaches beyond your own view of the data. YouTube Help is explicit that if you delete some or all of your watch history, YouTube will not base future video recommendations on that content. That is the intended effect for anyone deleting to reset their feed, and an unwanted side effect for anyone deleting purely for privacy who liked their recommendations.",
        "Google also notes that when you lack recent history and have recommendations turned off, YouTube features such as homepage recommendations are removed rather than merely degraded.",
      ],
    },
    {
      heading: "Auto-delete runs on a schedule you set once",
      body: [
        "Auto-delete is the control most people forget they enabled. Google offers automatic deletion of activity older than 3 months, 18 months, or 36 months, configured from My Activity, and it then runs continuously without further prompting.",
        "This produces the most confusing export of all: a history with a hard floor. If you set 18-month auto-delete two years ago and export today, your data appears to begin exactly 18 months ago, no matter how long you have used YouTube. People routinely read that as a broken export or a broken analyzer.",
        "The test is simple. If your earliest entry sits suspiciously close to exactly 3, 18, or 36 months before the export date, auto-delete is trimming the tail, and no tool can recover what Google has already removed.",
      ],
      list: [
        "3 months — the shortest retention window offered.",
        "18 months — the middle option, and the one most commonly enabled by default flows.",
        "36 months — the longest, and still a hard limit on any long-term analysis.",
        "Off — activity is retained until you delete it yourself.",
      ],
    },
    {
      heading: "Reading gaps in your own export",
      body: [
        "Put together, a gap in your watch history has four plausible explanations, and the export cannot distinguish them for you: you did not watch anything, history was paused, you deleted that range, or auto-delete trimmed it.",
        "A useful heuristic is the shape of the boundary. Auto-delete produces a sharp floor at a round age relative to today, and that floor moves forward every day. A manual deletion produces a gap with arbitrary edges, often aligned to calendar dates you chose in the interface. A pause produces a gap that ends when you remembered to switch it back on.",
      ],
    },
    {
      heading: "If you want a durable record",
      body: [
        "The one thing all three controls have in common is that they are irreversible from the outside. Once Google has deleted an entry, no export and no analyzer can bring it back.",
        "If your history matters to you as a personal record, export it periodically and keep the archives, particularly before you enable auto-delete or clear a range. Takeout can be set to export on a recurring schedule for exactly this reason.",
        "Then analyse the archive locally. The whole point of keeping your own copy is defeated if you hand it to a service whose retention policy you do not control any more than you controlled Google's.",
      ],
    },
    {
      heading: "Where each control actually lives",
      body: [
        "The three controls sit in two different places, which is part of why people lose track of what they switched on.",
        "Pausing and auto-delete are Google Account settings, managed through My Activity rather than through YouTube itself. That is also where the auto-delete schedule is chosen, and it applies to the activity type rather than to a single device or session.",
        "Deleting individual items or a date range can be done from My Activity as well, and clearing watch history is additionally offered inside YouTube's own settings. The same underlying record is affected either way.",
        "Because pausing is an account-level setting rather than a per-device one, turning it off on your laptop also stops recording on your phone and your TV. People are frequently surprised by this when a later export shows nothing from any device.",
      ],
    },
    {
      heading: "Export before you delete, not after",
      body: [
        "This is the ordering mistake that cannot be undone. Takeout exports the record as it exists at the moment the archive is built, so anything already deleted is simply absent, and nothing recovers it.",
        "If you are clearing history to reset your recommendations, or enabling auto-delete for privacy, request the export first and confirm the archive downloaded and opens correctly before you touch anything. A Takeout job can take a while to prepare and the download link does not stay available indefinitely, so leave yourself room rather than doing both in one sitting.",
        "The same applies to auto-delete in a subtler way: because it runs continuously, every day you wait after enabling it is another day of history quietly leaving the window.",
      ],
    },
    {
      heading: "What deleting your history does not do",
      body: [
        "It is worth being precise about scope, because 'delete my history' is often heard as broader than it is.",
        "Clearing watch history removes the record of what you watched. It does not remove your subscriptions, your playlists, your likes, your comments, or your uploads — those are separate records with separate controls, and they remain in a Takeout export after a full history wipe.",
        "It also does not affect copies you already made. An archive you downloaded last year is yours and is unaffected by anything you delete at Google, which is precisely why keeping your own periodic exports is the only durable option if this record matters to you.",
        "And it is not a privacy action against third parties who already received data. Deletion governs what Google holds and what it feeds into your recommendations going forward; it cannot reach anywhere the data has already gone.",
      ],
    },
  ],
};
