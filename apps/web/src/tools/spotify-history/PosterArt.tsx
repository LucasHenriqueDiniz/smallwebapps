/**
 * The picture to save: the year as a wheel of twelve months, each spoke as long
 * as the time heard, over the artists and songs of it. 1080 by 1350.
 */
import { fitSize, trackingOf, wrap, type Font } from "@/lib/poster/svg-text";
import type { PosterData } from "./poster-data";
import type { Row } from "./rank";
import { minutesIn, MONTHS, number } from "./words";

const [WIDTH, HEIGHT, MARGIN] = [1080, 1350, 76];
const [PAPER, PALE, PINK, GOLD, CORAL] = ["#2a1040", "#fff4fb", "#ff8fd0", "#ffc857", "#ff7a59"];
const WHEEL = { x: 836, y: 318, hole: 62, reach: 178 };
const FAMILIES: Record<Font, string> = { display: "'Bricolage Grotesque', sans-serif", body: "'Instrument Sans', sans-serif" };

type TextProps = { x: number; y: number; size: number; room: number; children: string; color?: string; font?: Font; anchor?: "middle" | "end"; least?: number };

/** One line, made smaller until it fits, then cut. */
function Line({ x, y, size, room, children, color = PALE, font = "display", anchor, least = 0.72 }: TextProps) {
  const fitted = Math.max(size * least, fitSize(children, font, size, room));
  return (
    <text x={x} y={y} fill={color} textAnchor={anchor} fontFamily={FAMILIES[font]} fontWeight={font === "display" ? 800 : 600} fontSize={fitted} letterSpacing={trackingOf(font) * fitted}>
      {wrap(children, font, fitted, room, 1)[0] ?? ""}
    </text>
  );
}

const point = (angle: number, radius: number) => `${WHEEL.x + Math.sin(angle) * radius} ${WHEEL.y - Math.cos(angle) * radius}`;

function Wheel({ months }: { months: number[] }) {
  const max = Math.max(1, ...months);
  const step = Math.PI / 6;
  return (
    <g>
      <circle cx={WHEEL.x} cy={WHEEL.y} r={WHEEL.reach} fill="#000" opacity=".22" />
      {months.map((ms, month) => {
        const [from, to] = [month * step + 0.035, (month + 1) * step - 0.035];
        const out = WHEEL.hole + 8 + (ms / max) * (WHEEL.reach - WHEEL.hole - 8);
        const spoke = `M ${point(from, WHEEL.hole)} L ${point(from, out)} A ${out} ${out} 0 0 1 ${point(to, out)} L ${point(to, WHEEL.hole)} Z`;
        return <path key={month} d={spoke} fill={[PINK, CORAL, GOLD][month % 3]} />;
      })}
      {MONTHS.map((name, month) => <Line key={name} x={Number(point((month + 0.5) * step, WHEEL.reach + 26).split(" ")[0])} y={Number(point((month + 0.5) * step, WHEEL.reach + 26).split(" ")[1]) + 9} size={26} room={60} anchor="middle" font="body">{name[0]}</Line>)}
    </g>
  );
}

function Places({ y, heading, rows }: { y: number; heading: string; rows: Row[] }) {
  return (
    <g>
      <Line x={MARGIN} y={y} size={36} room={500} color={GOLD}>{heading}</Line>
      {rows.map((row, i) => (
        <g key={row.id}>
          <Line x={MARGIN} y={y + 64 + i * 58} size={40} room={50} color={PINK}>{String(i + 1)}</Line>
          <Line x={MARGIN + 62} y={y + 64 + i * 58} size={46} room={row.by ? 560 : 866}>{row.name}</Line>
          {row.by && <Line x={WIDTH - MARGIN} y={y + 64 + i * 58} size={30} room={280} color="#d9bfe8" font="body" anchor="end">{row.by}</Line>}
        </g>
      ))}
    </g>
  );
}

export function PosterArt({ data, isExample }: { data: PosterData; isExample: boolean }) {
  const { title, ms, artists, songs, months } = data;
  const minutes = number(minutesIn(ms));
  const top = artists.map((row) => row.name).join(", ");
  return (
    <svg className="sh-sheet" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${title}: ${minutes} minutes listened. Top artists: ${top}.`}>
      <rect width={WIDTH} height={HEIGHT} fill={PAPER} />
      <Line x={MARGIN} y={136} size={46} room={520} color={PINK}>My listening</Line>
      <Line x={MARGIN} y={268} size={132} room={500} least={0.4}>{title}</Line>
      <Line x={MARGIN} y={424} size={108} room={500} color={GOLD}>{minutes}</Line>
      <Line x={MARGIN} y={480} size={40} room={500} font="body">minutes played</Line>
      <Wheel months={months} />
      <Places y={570} heading="Top artists" rows={artists} />
      <Places y={926} heading="Top songs" rows={songs} />
      <Line x={MARGIN} y={1306} size={32} room={WIDTH - MARGIN * 2} color="#d9bfe8" font="body">{isExample ? "Made-up listener. smallwebapps.com" : "smallwebapps.com"}</Line>
    </svg>
  );
}
