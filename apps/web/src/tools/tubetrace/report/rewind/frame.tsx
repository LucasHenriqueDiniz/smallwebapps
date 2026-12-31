/** What every poster is built from: the sheet, fitted text, a printed cover and a round face. */
import { useContext, type ReactNode } from "react";
import { CoverDrawing, FaceDrawing, type Video } from "../art/pictures";
import { ExampleContext } from "../parts";
import { fitSize, trackingOf, wrap, type Font } from "@/lib/poster/svg-text";

export const WIDTH = 1080;
export const HEIGHT = 1350;
export const MARGIN = 76;
export const ROOM = WIDTH - MARGIN * 2;
/** Room for a line near the foot, where the save button covers the right corner on the page. */
export const FOOT_ROOM = ROOM - 118;

const FAMILIES: Record<Font, string> = {
  display: "'Bricolage Grotesque', sans-serif",
  body: "'Instrument Sans', sans-serif",
};
const LEADING: Record<Font, number> = { display: 1, body: 1.25 };
const CREDIT_SIZE = 42;

/** Shapes to cut pictures with, in the box each picture is drawn in. The names repeat in every poster on purpose: the shapes do too. */
const Cutters = () => (
  <defs>
    <clipPath id="tt-cut-cover"><rect width="320" height="180" rx="2" /></clipPath>
    <clipPath id="tt-cut-face"><circle cx="50" cy="50" r="50" /></clipPath>
  </defs>
);

type SheetProps = { alt: string; paper: string; ink: string; children: ReactNode };

export function Sheet({ alt, paper, ink, children }: SheetProps) {
  const isExample = useContext(ExampleContext);
  return (
    <svg className="tt-sheet" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={alt}>
      <Cutters />
      <rect width={WIDTH} height={HEIGHT} fill={paper} />
      {children}
      <Words x={MARGIN} y={1290} font="body" size={CREDIT_SIZE} color={ink}>{isExample ? "Made-up viewer. smallwebapps.com" : "smallwebapps.com"}</Words>
    </svg>
  );
}

type WordsProps = {
  x: number;
  /** The baseline of the first line. */
  y: number;
  size: number;
  color: string;
  font?: Font;
  room?: number;
  /** Above 1, the text wraps and what is left over ends in "…". At 1 it shrinks to fit. */
  lines?: number;
  anchor?: "start" | "middle" | "end";
  children: string;
};

export function Words({ x, y, size, color, font = "display", room = ROOM, lines = 1, anchor = "start", children }: WordsProps) {
  const drawn = lines === 1 ? fitSize(children, font, size, room) : size;
  const rows = lines === 1 ? [children] : wrap(children, font, size, room, lines);
  return (
    <text x={x} y={y} fill={color} textAnchor={anchor} fontFamily={FAMILIES[font]} fontWeight={font === "display" ? 800 : 600} fontSize={drawn} letterSpacing={trackingOf(font) * drawn}>
      {rows.map((row, i) => <tspan key={i} x={x} dy={i === 0 ? 0 : drawn * LEADING[font]}>{row}</tspan>)}
    </text>
  );
}

type PrintProps = { x: number; y: number; width: number; tilt?: number; video: Video; border?: number };

/** A cover printed on photo paper. `x` and `y` are its middle. */
export function Print({ x, y, width, tilt = 0, video, border = width * 0.032 }: PrintProps) {
  const height = (width * 9) / 16;
  const paper = { width: width + border * 2, height: height + border * 2, rx: border * 0.5 };
  return (
    <g transform={`translate(${x - width / 2} ${y - height / 2}) rotate(${tilt} ${width / 2} ${height / 2})`}>
      <rect x={-border + width * 0.012} y={-border + width * 0.024} {...paper} fill="#000" opacity=".22" />
      <rect x={-border} y={-border} {...paper} fill="#fff" />
      <g transform={`scale(${width / 320})`} clipPath="url(#tt-cut-cover)"><CoverDrawing video={video} /></g>
    </g>
  );
}

type RoundProps = { x: number; y: number; size: number; channel: string; ring?: string };

/** A channel's face in a circle. `x` and `y` are its middle. */
export function Round({ x, y, size, channel, ring }: RoundProps) {
  return (
    <>
      {ring && <circle cx={x} cy={y} r={size / 2 + Math.max(5, size * 0.03)} fill={ring} />}
      <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})`} clipPath="url(#tt-cut-face)"><FaceDrawing channel={channel} /></g>
    </>
  );
}
