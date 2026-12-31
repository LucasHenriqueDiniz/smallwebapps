import type { AppDefinition } from "@smallwebapps/data";

export const audioCutter: AppDefinition = {
  slug: "audio-cutter",
  name: "Cut Audio",
  category: "Audio Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Mark a part of an MP3 or a recording on its waveform and save only that part.",
  longDescription:
    "Keep the chorus for a ringtone, or the one answer you need from an hour of interview. The file is drawn as a waveform: mark where your part begins and ends, listen to it, and save it in the format it came in.",
  appUrl: "/apps/audio-cutter/",
  landingUrl: "/apps/audio-cutter/",
  tags: ["cut audio", "mp3 cutter", "cut", "trim audio", "m4a", "ringtone"],
  features: [
    "MP3, M4A, AAC, WAV, OGG, Opus, FLAC and WebM recordings",
    "A waveform to aim by, with a close up for long recordings",
    "Saved in the same format, without compressing it again",
    "Keeps the title and the artist",
  ],
  faq: [
    { question: "Does cutting an MP3 lower its quality?", answer: "No. The sound inside is copied as it is. That is also why a cut can miss your mark by a little: an MP3 is made of short blocks, and they are not split. At the usual 44.1 or 48 kHz that is under a tenth of a second." },
    { question: "Can I make a ringtone with it?", answer: "It makes the sound file. It does not install it: how a file becomes a ringtone depends on your phone." },
    { question: "How do I find one moment in a long recording?", answer: "Drag near it on the upper strip. Then use the strip under it, which shows ten seconds, or the arrow keys, which move a tenth of a second." },
    { question: "Does it work with WhatsApp voice messages?", answer: "Yes, the .opus files of a voice message open and are saved as .opus." },
  ],
  content: {
    howToUse: [
      "Drop a sound file and wait for its waveform.",
      "Drag the two handles, type the times, or press Start here and End here while it plays.",
      "Press Play the piece, then Cut this piece.",
      "Listen to the result and download it.",
    ],
    limitations: [
      "It keeps one piece. It does not join files, add fades or change the volume.",
      "An ordinary WAV is cut exactly. Other files are copied in whole blocks, so a cut can miss a mark by a few of them: usually under a tenth of a second, more at a low sample rate. The page gives the number for your file.",
      "It does not open Apple Lossless, or a WAV with compressed sound such as ADPCM.",
      "An older browser, such as Safari before version 26, draws no waveform for files over 100 MB or 20 minutes. It still cuts them.",
      "A browser may not be able to play every format. The cut works all the same.",
    ],
    privacy: "The recording is opened, cut and saved by your own device. No copy of it is sent anywhere.",
  },
  seo: {
    title: "Cut an MP3 Online: Trim Audio Without Uploading",
    description: "Mark part of an MP3, M4A, WAV or FLAC on its waveform and save just that, in the same format and without compressing it again. Nothing is uploaded.",
  },
};
