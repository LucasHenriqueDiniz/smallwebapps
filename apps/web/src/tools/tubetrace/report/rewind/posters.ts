/** The posters of a year, in the order the rewind tells it. */
import type { ReactNode } from "react";
import type { Rewind } from "../../rewind";
import type { Scope } from "../scope";
import { ChannelPoster, CrowdPoster, TopPoster } from "./channel-posters";
import { DaysPoster, HourPoster, YearPoster } from "./time-posters";
import { AgainPoster, FirstPoster, MarathonPoster } from "./video-posters";

export type PosterProps = { rewind: Rewind; scope: Scope };
export type Poster = { id: string; name: string; Draw: (props: PosterProps) => ReactNode };

const POSTERS: (Poster & { needs?: (rewind: Rewind) => unknown })[] = [
  { id: "year", name: "The year", Draw: YearPoster },
  { id: "channel", name: "Channel of the year", Draw: ChannelPoster, needs: ({ top }) => top.length },
  { id: "top", name: "The top channels", Draw: TopPoster, needs: ({ top }) => top.length },
  { id: "first", name: "The first video", Draw: FirstPoster },
  { id: "again", name: "The same video again", Draw: AgainPoster, needs: ({ again }) => again },
  { id: "hour", name: "The hour", Draw: HourPoster },
  { id: "marathon", name: "The longest sitting", Draw: MarathonPoster, needs: ({ marathon }) => marathon },
  { id: "crowd", name: "The new channels", Draw: CrowdPoster, needs: ({ crowd }) => crowd.names.length },
  { id: "days", name: "Day by day", Draw: DaysPoster },
];

/** Every poster the year has something to say on. A file with no repeats and no sittings gets fewer. */
export const postersFor = (rewind: Rewind): Poster[] => POSTERS.filter(({ needs }) => !needs || needs(rewind));
