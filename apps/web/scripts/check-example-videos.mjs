/**
 * Asks YouTube, for each video of the watch-history example, whether it is still
 * public and still has the name and the channel the example gives it.
 *
 *   pnpm --dir apps/web run check:example
 *
 * Not part of CI: a creator renaming a video is no reason to stop a deploy.
 */
import { PASSING, REGULARS } from "../src/tools/tubetrace/sample-videos.ts";

const AT_ONCE = 8;
const plain = (text) => text.trim().replace(/\s+/g, " ");

const videos = [
  ...Object.values(REGULARS).flatMap(({ name, videos: list }) => list.map(([id, , title]) => ({ id, title, channel: name }))),
  ...PASSING.map(([channel, id, , title]) => ({ id, title, channel })),
];

async function problemWith({ id, title, channel }) {
  const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${watch}`);
  if (!response.ok) return `answers ${response.status}`;
  const found = await response.json();
  if (plain(found.title) !== title) return `is now called "${found.title}"`;
  if (plain(found.author_name) !== channel) return `is now by "${found.author_name}"`;
  return null;
}

const queue = [...videos];
let wrong = 0;
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let video = queue.shift(); video; video = queue.shift()) {
    const problem = await problemWith(video);
    if (!problem) continue;
    wrong += 1;
    console.log(`${video.id} (${video.channel}, "${video.title}") ${problem}`);
  }
}));
console.log(`${videos.length - wrong} of ${videos.length} videos are as the example says.`);
process.exitCode = wrong > 0 ? 1 : 0;
