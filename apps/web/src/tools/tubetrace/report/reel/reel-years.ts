/** What the reel says about each year of the example. Worked out at build time; the browser gets the result. */
import { byChannel, topVideosOf, type ChannelStats } from "../../channels";
import { coverAddress, videoId } from "../../covers";
import { stampEntries, yearsIn } from "../../recap";
import { SAMPLE_TIME_ZONE, sampleHistory, samplePicture } from "../../sample";
import { mostRewatched } from "../../videos";

const TOP = 5;
/** Enough covers for two strips taller than the panel. */
const ON_TAPE = 14;
const FACE_SIZE = 176;

/** Each year a colour that white reads on. */
const PAPERS = ["#c51f3a", "#155ac2", "#6a3fd0", "#1f7a54", "#a8460a", "#1d3a86"];

export type ReelYear = {
  year: number;
  paper: string;
  views: number;
  channels: number;
  top: { channel: string; views: number; face: string }[];
  again: { title: string; channel: string; count: number; cover: string };
  /** One cover per channel below the top five, those met that year first, so the tape changes with the year. */
  tape: string[];
};

/** The same cover with four times the pixels. YouTube puts black bars above and below it. */
const largeCover = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`The example has no ${what}.`);
  return value;
}

export function reelYears(): ReelYear[] {
  const all = stampEntries(sampleHistory(), SAMPLE_TIME_ZONE);
  const metIn = new Map(byChannel(all).map(({ channel, views }) => [channel, views[0].local.year]));
  return yearsIn(all).map((year, i) => {
    const stamped = all.filter(({ local }) => local.year === year);
    const channels = byChannel(stamped);
    const [{ title, channel, count, url }] = mostRewatched(stamped, 1);
    const again = must(videoId(url), `video opened twice in ${year}`);
    const isNew = (stats: ChannelStats) => metIn.get(stats.channel) === year;
    const others = channels.slice(TOP);
    const tape = [...others.filter(isNew), ...others.filter((stats) => !isNew(stats))].slice(0, ON_TAPE).flatMap((stats) => {
      const id = videoId(topVideosOf(stats, 1)[0]?.url);
      return id ? [coverAddress(id)] : [];
    });
    return {
      year,
      paper: PAPERS[i % PAPERS.length],
      views: stamped.length,
      channels: channels.length,
      top: channels.slice(0, TOP).map((stats) => ({
        channel: stats.channel,
        views: stats.views.length,
        face: must(samplePicture(stats.channel, FACE_SIZE), `picture of ${stats.channel}`),
      })),
      again: { title, channel, count, cover: largeCover(again) },
      tape,
    };
  });
}
