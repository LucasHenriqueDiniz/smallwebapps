/** The posters about when: the year itself, the hour of the day and every single day. */
import { topVideosOf } from "../../channels";
import type { Column } from "../../rewind";
import type { Video } from "../art/pictures";
import { count, hour, number } from "../format";
import { FOOT_ROOM, MARGIN, Print, ROOM, Sheet, Words } from "./frame";
import type { PosterProps } from "./posters";


/** Where each print of the pile lies, back to front: x, y, width, tilt. */
const PILE: [number, number, number, number][] = [
  [262, 520, 400, -9], [828, 506, 400, 8], [226, 824, 384, 7], [858, 836, 384, -7], [540, 480, 400, 2], [566, 884, 400, -3], [540, 676, 540, -4],
];

/** The most opened video of each top channel, then the second of each. The best one goes on top. */
function pileOf({ top }: PosterProps["rewind"]): Video[] {
  const byRank = top.map((stats) => topVideosOf(stats, 2).map(({ label, url }) => ({ title: label, channel: stats.channel, url })));
  return [0, 1].flatMap((place) => byRank.flatMap((videos) => videos[place] ?? [])).slice(0, PILE.length).reverse();
}

export function YearPoster({ rewind, scope: { label } }: PosterProps) {
  const pile = pileOf(rewind);
  return (
    <Sheet paper="#c51f3a" ink="#ffdce1" alt={`${label} on YouTube: ${count(rewind.views, "video")} opened, from ${count(rewind.channels, "channel")}.`}>
      <Words x={MARGIN - 10} y={372} size={440} color="#fff" room={ROOM + 20}>{label}</Words>
      {pile.map((video, i) => {
        const [x, y, width, tilt] = PILE[PILE.length - pile.length + i];
        return <Print key={video.url} x={x} y={y} width={width} tilt={tilt} video={video} />;
      })}
      <Words x={MARGIN - 6} y={1166} size={196} color="#fff" room={600}>{number(rewind.views)}</Words>
      <Words x={MARGIN} y={1230} size={50} font="body" color="#fff">{`${rewind.views === 1 ? "video" : "videos"} opened, ${count(rewind.channels, "channel")}`}</Words>
    </Sheet>
  );
}

const DIAL = { x: 540, y: 558, inner: 282, reach: 196, bar: 54 };
const HOUR_MARKS = [["12 am", 0, -200], ["6 am", 208, 12], ["noon", 0, 224], ["6 pm", -208, 12]] as const;
const isDark = (h: number) => h < 6 || h > 20;

export function HourPoster({ scope: { clock, year } }: PosterProps) {
  const { hours, peakHour } = clock;
  const most = hours[peakHour];
  return (
    <Sheet paper="#101f45" ink="#b4c4e6" alt={`Peak hour: ${hour(peakHour)}, with ${count(most, "video")}.`}>
      <g transform={`translate(${DIAL.x} ${DIAL.y})`}>
        <circle r={DIAL.inner - 20} fill="#1a2d60" />
        {hours.map((value, h) => {
          const length = 14 + (value / most) * DIAL.reach;
          return <rect key={h} x={-DIAL.bar / 2} y={-DIAL.inner - length} width={DIAL.bar} height={length} rx="12" fill={h === peakHour ? "#ff9142" : isDark(h) ? "#4f6bbb" : "#9cc3ff"} transform={`rotate(${h * 15 + 7.5})`} />;
        })}
        {HOUR_MARKS.map(([label, x, y]) => <Words key={label} x={x} y={y} size={36} font="body" color="#b4c4e6" anchor="middle">{label}</Words>)}
        <Words x={0} y={46} size={136} color="#fff" anchor="middle" room={296}>{hour(peakHour)}</Words>
      </g>
      <Words x={MARGIN} y={1148} size={104} color="#fff">{year === null ? "The YouTube hour" : `The hour of ${year}`}</Words>
      <Words x={MARGIN} y={1218} size={50} font="body" color="#dbe6ff" room={FOOT_ROOM}>{`${count(most, "video")} between ${hour(peakHour)} and ${hour((peakHour + 1) % 24)}`}</Words>
    </Sheet>
  );
}

const TOTEMS = { top: 92, height: 850 };

/** One column a month, a bar a day, wider with every video: the year as twelve carved posts. */
function Totem({ column, x, pitch, most }: { column: Column; x: number; pitch: number; most: number }) {
  const step = TOTEMS.height / Math.max(31, column.bars.length);
  return (
    <g>
      {column.bars.map((value, i) => {
        const width = value === 0 ? 5 : 14 + (value / most) ** 0.8 * (Math.min(pitch, 150) - 20);
        return <rect key={i} x={x - width / 2} y={TOTEMS.top + i * step} width={width} height={step * 0.74} rx={step * 0.3} fill={value === 0 ? "#ef9dab" : "#c51f3a"} />;
      })}
    </g>
  );
}

export function DaysPoster({ rewind: { columns, daysWithVideo }, scope: { year } }: PosterProps) {
  const pitch = ROOM / columns.length;
  const most = Math.max(...columns.flatMap(({ bars }) => bars));
  const middle = (i: number) => MARGIN + pitch * (i + 0.5);
  return (
    <Sheet paper="#ffc6ce" ink="#8a1230" alt={`${count(daysWithVideo, "day")} with at least one video${year === null ? "" : ` in ${year}`}.`}>
      {columns.map((column, i) => <Totem key={column.label} column={column} x={middle(i)} pitch={pitch} most={most} />)}
      {columns.map(({ label }, i) => <Words key={label} x={middle(i)} y={1000} size={40} font="body" color="#8a1230" anchor="middle" room={pitch}>{year === null ? `’${label.slice(2)}` : label[0]}</Words>)}
      <Words x={MARGIN - 4} y={1160} size={160} color="#8a1230" room={FOOT_ROOM}>{count(daysWithVideo, "day")}</Words>
      <Words x={MARGIN} y={1226} size={50} font="body" color="#8a1230">with a video in them</Words>
    </Sheet>
  );
}

