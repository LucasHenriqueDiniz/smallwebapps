/** The posters about who: the channel of the year, the top five and the crowd of new faces. */
import { topVideosOf } from "../../channels";
import { count, number, percent } from "../format";
import { FOOT_ROOM, MARGIN, Print, ROOM, Round, Sheet, WIDTH, Words } from "./frame";
import type { PosterProps } from "./posters";
import { wrap } from "@/lib/poster/svg-text";

const range = (length: number) => Array.from({ length }, (_, i) => i);

const HALO = { x: 540, y: 575, size: 590 };
/** The channel's own videos, sticking out from behind its face: x, y, width, tilt. */
const BEHIND: [number, number, number, number][] = [[212, 360, 330, -11], [880, 392, 330, 9], [196, 772, 330, 8], [886, 792, 330, -8]];
const NAME = { y: 1060, size: 112, step: 104 };

export function ChannelPoster({ rewind: { top, views: all }, scope: { year } }: PosterProps) {
  const [{ channel, views }] = top;
  const name = wrap(channel, "display", NAME.size, ROOM, 2);
  const below = NAME.y + (name.length - 1) * NAME.step;
  return (
    <Sheet paper="#ff9142" ink="#4a1d02" alt={`Channel of ${year ?? "all these years"}: ${channel}, with ${count(views.length, "video")}.`}>
      <Words x={MARGIN} y={168} size={104} color="#101f45">{year === null ? "Number one channel" : `Channel of ${year}`}</Words>
      <circle cx={HALO.x} cy={HALO.y} r="372" fill="#ffb27a" />
      {topVideosOf(top[0], BEHIND.length).map(({ label, url }, i) => {
        const [x, y, width, tilt] = BEHIND[i];
        return <Print key={url} x={x} y={y} width={width} tilt={tilt} video={{ title: label, channel, url }} />;
      })}
      <Round x={HALO.x} y={HALO.y} size={HALO.size} channel={channel} ring="#fff" />
      <Words x={MARGIN} y={name.length === 1 ? NAME.y + 40 : NAME.y} size={NAME.size} color="#101f45" lines={2}>{channel}</Words>
      <Words x={MARGIN} y={below + (name.length === 1 ? 118 : 66)} size={50} font="body" color="#4a1d02" room={FOOT_ROOM}>{`${count(views.length, "video")}, ${percent(views.length, all)} of everything opened`}</Words>
    </Sheet>
  );
}

const ROWS = { top: 296, pitch: 180, face: 152 };

export function TopPoster({ rewind: { top }, scope: { label } }: PosterProps) {
  return (
    <Sheet paper="#fff3e0" ink="#6b5335" alt={`Top channels of ${label}: ${top.map(({ channel, views }, i) => `${i + 1}, ${channel}, ${number(views.length)}`).join("; ")}.`}>
      <Words x={MARGIN} y={186} size={132} color="#101f45">{top.length === 5 ? "The top five" : "The top channels"}</Words>
      {top.map(({ channel, views }, i) => {
        const y = ROWS.top + ROWS.pitch * i + ROWS.face / 2 - 10;
        const lines = wrap(channel, "display", 58, 640, 2).length;
        return (
          <g key={channel}>
            <Words x={MARGIN + 44} y={y + 40} size={118} color="#c51f3a" anchor="middle">{String(i + 1)}</Words>
            <Round x={268} y={y} size={ROWS.face} channel={channel} />
            <Words x={376} y={lines === 1 ? y - 4 : y - 34} size={58} color="#101f45" room={640} lines={2}>{channel}</Words>
            <Words x={376} y={lines === 1 ? y + 54 : y + 76} size={44} font="body" color="#6b5335">{count(views.length, "video")}</Words>
          </g>
        );
      })}
    </Sheet>
  );
}

const CROWD = { bottom: 850, tightness: 0.9, columns: [7, 5, 4, 3, 2] };
/** Every other row starts half a step to the left and holds one more, so the crowd runs off both edges. */
const isShifted = (row: number) => row % 2 === 1;
const peopleBefore = (row: number, columns: number) => row * columns + Math.floor(row / 2);
const rowsThatFill = (columns: number) => Math.ceil(CROWD.bottom / ((WIDTH / columns) * CROWD.tightness));
/** The smallest faces this many people can cover the sheet with. */
const crowdColumns = (people: number) => CROWD.columns.find((columns) => peopleBefore(rowsThatFill(columns), columns) <= people) ?? 2;

export function CrowdPoster({ rewind: { crowd }, scope: { year } }: PosterProps) {
  const columns = crowdColumns(crowd.names.length);
  const pitch = WIDTH / columns;
  const step = pitch * CROWD.tightness;
  const rows = range(rowsThatFill(columns)).filter((row) => peopleBefore(row, columns) < crowd.names.length);
  const line = crowd.areNew ? `never opened before ${year}` : `opened in ${year ?? "all these years"}`;
  return (
    <Sheet paper="#1f7a54" ink="#d5f2dc" alt={`${count(crowd.names.length, "channel")} ${line}.`}>
      {rows.flatMap((row) =>
        crowd.names.slice(peopleBefore(row, columns), peopleBefore(row + 1, columns)).map((channel, i) => (
          <Round key={channel} x={pitch * (i + (isShifted(row) ? 0 : 0.5))} y={CROWD.bottom - pitch * 0.52 - (rows.length - 1 - row) * step} size={pitch * 0.9} channel={channel} />
        )),
      )}
      <Words x={MARGIN - 6} y={1082} size={250} color="#ffe08a" room={ROOM}>{number(crowd.names.length)}</Words>
      <Words x={MARGIN} y={1158} size={62} font="body" color="#fff">{crowd.names.length === 1 ? "channel" : "channels"}</Words>
      <Words x={MARGIN} y={1226} size={50} font="body" color="#fff" room={FOOT_ROOM}>{line}</Words>
    </Sheet>
  );
}
