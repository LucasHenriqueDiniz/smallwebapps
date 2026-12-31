/** The posters about what: the first video, the one opened most and the longest sitting. */
import type { StampedEntry } from "../../recap";
import { CoverDrawing } from "../art/pictures";
import { clockTime, count, day, dayWithWeekday, duration, number } from "../format";
import { channelName } from "../parts";
import { FOOT_ROOM, MARGIN, Print, ROOM, Sheet, Words } from "./frame";
import type { PosterProps } from "./posters";
import { widthOf, wrap } from "@/lib/poster/svg-text";

const withoutYear = (text: string) => text.replace(/, \d{4}$/, "");

const TITLE = 66;
/** The lowest line that still clears the credit. */
const CAPTION_END = 1226;

/** A title of up to three lines with its channel under it. It starts at `y`, or higher when it needs the room. */
function Caption({ title, channel, y, color, soft, room = ROOM }: { title: string; channel: string; y: number; color: string; soft: string; room?: number }) {
  const height = (wrap(title, "display", TITLE, room, 3).length - 1) * TITLE + 62;
  const top = Math.min(y, CAPTION_END - height);
  return (
    <>
      <Words x={MARGIN} y={top} size={TITLE} color={color} room={room} lines={3}>{title}</Words>
      <Words x={MARGIN} y={top + height} size={46} font="body" color={soft} room={FOOT_ROOM}>{channelName(channel)}</Words>
    </>
  );
}

export function FirstPoster({ rewind: { first: { entry, local } }, scope: { year } }: PosterProps) {
  const date = year === null ? day(local.day) : withoutYear(day(local.day));
  return (
    <Sheet paper="#a9d2ff" ink="#1d3b66" alt={`The first video${year === null ? " in the file" : ` of ${year}`}, on ${day(local.day)}: ${entry.title}, from ${channelName(entry.channel)}.`}>
      <Words x={MARGIN} y={190} size={124} color="#101f45">{year === null ? "It began with" : `${year} began with`}</Words>
      <Print x={540} y={584} width={812} tilt={-3} video={entry} />
      <rect x="430" y="296" width="230" height="66" fill="#ffe9b0" opacity=".92" transform="rotate(-5 545 329)" />
      <g transform="translate(836 838) rotate(9)">
        <circle r="132" fill="#c51f3a" />
        <circle r="116" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="4 13" strokeLinecap="round" />
        <Words x={0} y={8} size={76} color="#fff" anchor="middle" room={206}>{date}</Words>
        <Words x={0} y={56} size={40} font="body" color="#fff" anchor="middle" room={180}>{clockTime(local)}</Words>
      </g>
      <Caption title={entry.title} channel={entry.channel} y={1036} color="#101f45" soft="#1d3b66" room={ROOM - 40} />
    </Sheet>
  );
}

const STACK = 5;

export function AgainPoster({ rewind: { again } }: PosterProps) {
  if (!again) return null;
  const sheets = Math.min(STACK, again.count - 1);
  const times = `${number(again.count)}×`;
  const beside = MARGIN + Math.min(620, widthOf(times, "display", 350));
  return (
    <Sheet paper="#ffd24a" ink="#5c3d00" alt={`Opened ${number(again.count)} times: ${again.title}, from ${channelName(again.channel)}.`}>
      <Words x={MARGIN - 8} y={344} size={350} color="#c51f3a" room={620}>{times}</Words>
      <Words x={beside} y={238} size={92} color="#42260a" room={350}>the same</Words>
      <Words x={beside} y={330} size={92} color="#42260a" room={350}>video</Words>
      {Array.from({ length: sheets }, (_, i) => {
        const behind = sheets - i;
        return <rect key={i} x={118 + behind * 5} y={452 - behind * 7} width="844" height="500" rx="12" fill={behind % 2 ? "#f3e6c0" : "#fff8e4"} stroke="#c99a1c" strokeWidth="2" transform={`rotate(${2 + (behind % 2 ? -1 : 1) * behind * 1.3} 540 700)`} />;
      })}
      <Print x={540} y={702} width={790} tilt={2} video={again} />
      <Caption title={again.title} channel={again.channel} y={1072} color="#42260a" soft="#5c3d00" room={ROOM - 20} />
    </Sheet>
  );
}

const GRID = { top: 388, bottom: 1072, gap: 22, most: 20, columns: [2, 3, 4] };

type Tile = { x: number; y: number; view: StampedEntry };

/** The widest a cover can be with this many in a row, so that every row still fits. */
function coverWidth(columns: number, videos: number): number {
  const rows = Math.ceil(videos / columns);
  const byHeight = (GRID.bottom - GRID.top - GRID.gap * (rows - 1)) / rows;
  return Math.min((ROOM - GRID.gap * (columns - 1)) / columns, (byHeight * 16) / 9);
}

/** The videos in the order they were opened, along a path that turns back at the end of each row. */
function tilesFor(views: readonly StampedEntry[]): { tiles: Tile[]; width: number; height: number } {
  const shown = views.slice(0, GRID.most);
  const columns = GRID.columns.reduce((best, next) => (coverWidth(next, shown.length) > coverWidth(best, shown.length) ? next : best));
  const width = coverWidth(columns, shown.length);
  const height = (width * 9) / 16;
  const rows = Math.ceil(shown.length / columns);
  const left = MARGIN + (ROOM - columns * (width + GRID.gap) + GRID.gap) / 2;
  const top = GRID.top + (GRID.bottom - GRID.top - rows * (height + GRID.gap) + GRID.gap) / 2;
  const tiles = shown.map((view, i) => {
    const row = Math.floor(i / columns);
    const place = row % 2 ? columns - 1 - (i % columns) : i % columns;
    return { x: left + place * (width + GRID.gap), y: top + row * (height + GRID.gap), view };
  });
  return { tiles, width, height };
}

export function MarathonPoster({ rewind: { marathon } }: PosterProps) {
  if (!marathon) return null;
  const { views, minutes } = marathon;
  const [first, last] = [views[0], views[views.length - 1]];
  const { tiles, width, height } = tilesFor(views);
  const hidden = views.length - tiles.length;
  const total = number(views.length);
  return (
    <Sheet paper="#2b1145" ink="#cbb8ff" alt={`${count(views.length, "video")} in one go on ${dayWithWeekday(first.local.day)}, from ${clockTime(first.local)} to ${clockTime(last.local)}.`}>
      <Words x={MARGIN - 8} y={326} size={330} color="#ffd166" room={520}>{total}</Words>
      <Words x={MARGIN + 24 + Math.min(520, widthOf(total, "display", 330))} y={214} size={104} color="#fff" room={420} lines={2}>videos in one go</Words>
      <path d={`M${tiles.map(({ x, y }) => `${x + width / 2} ${y + height / 2}`).join("L")}`} fill="none" stroke="#7048d8" strokeWidth="14" strokeLinejoin="round" />
      {tiles.map(({ x, y, view }, i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <rect x="-5" y="-5" width={width + 10} height={height + 10} rx="8" fill="#fff" />
          <g transform={`scale(${width / 320})`} clipPath="url(#tt-cut-cover)"><CoverDrawing video={view.entry} /></g>
        </g>
      ))}
      {hidden > 0 && <Words x={MARGIN + ROOM} y={1104} size={44} font="body" color="#cbb8ff" anchor="end">{`and ${number(hidden)} more`}</Words>}
      <Words x={MARGIN} y={1158} size={66} color="#fff" room={FOOT_ROOM}>{dayWithWeekday(first.local.day)}</Words>
      <Words x={MARGIN} y={1224} size={48} font="body" color="#e4d9ff" room={FOOT_ROOM}>{`${clockTime(first.local)} to ${clockTime(last.local)}, ${duration(minutes)}`}</Words>
    </Sheet>
  );
}
