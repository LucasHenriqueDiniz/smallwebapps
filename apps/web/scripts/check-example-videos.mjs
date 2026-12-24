/**
 * Asks YouTube, for each video of the watch-history example, whether it is still
 * public and still has the name and the channel the example gives it, and for
 * each channel whether its picture still answers.
 *
 *   pnpm --dir apps/web run check:example
 *
 * Not part of CI: a creator renaming a video is no reason to stop a deploy.
 */
import { CHANNEL_PICTURES, PASSING, REGULARS } from "../src/tools/tubetrace/sample-videos.ts";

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

/** The picture of a channel moves when the channel changes it: copy the new address from the channel's page. */
async function problemWithPicture([, path]) {
  const response = await fetch(`https://yt3.googleusercontent.com/${path}=s88-c-k-c0x00ffffff-no-rj`);
  return response.ok ? null : `answers ${response.status}`;
}

/** Runs the check on each item, a few at once, says what is wrong and returns how many are. */
async function countWrong(items, check, nameOf) {
  const queue = [...items];
  let wrong = 0;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const problem = await check(item);
      if (!problem) continue;
      wrong += 1;
      console.log(`${nameOf(item)} ${problem}`);
    }
  }));
  return wrong;
}

const pictures = Object.entries(CHANNEL_PICTURES);
const wrongVideos = await countWrong(videos, problemWith, ({ id, channel, title }) => `${id} (${channel}, "${title}")`);
const wrongPictures = await countWrong(pictures, problemWithPicture, ([channel]) => `The picture of ${channel}`);
console.log(`${videos.length - wrongVideos} of ${videos.length} videos are as the example says.`);
console.log(`${pictures.length - wrongPictures} of ${pictures.length} channel pictures answer.`);
process.exitCode = wrongVideos + wrongPictures > 0 ? 1 : 0;
