/**
 * The covers of the example: a scene for each of the nine invented channels,
 * changed a little for every video, with the few words a cover shouts.
 */
import type { ReactNode } from "react";
import { trackingOf, widthOf } from "../rewind/svg-text";
import { hashOf } from "./house";
import type { SampleArt, Video } from "./pictures";
import { Ball, Cloud, Lamp, Paula, sampleFace } from "./sample-faces";

type Scene = (turn: number, title: string) => ReactNode;

const INK = "#101a33";
const range = (length: number) => Array.from({ length }, (_, i) => i);
const pick = <T,>(items: T[], turn: number) => items[turn % items.length];
const Back = ({ fill }: { fill: string }) => <rect width="320" height="180" fill={fill} />;

const LOAVES = [
  <g key="boule">
    <path d="M82 122c-8-56 40-82 80-82s90 26 82 82z" fill="#b5651d" />
    <path d="M98 88c12-26 36-36 64-36s54 10 66 36c-18-14-40-20-66-20s-48 6-64 20z" fill="#dd9445" />
    <path d="M122 60q16 22 8 50M160 54q14 24 6 56M198 60q10 22 2 48" fill="none" stroke="#fbe3b8" strokeWidth="8" strokeLinecap="round" />
  </g>,
  <g key="baguettes" transform="rotate(-9 160 100)">
    {range(3).map((i) => <g key={i} transform={`translate(${i * 14} ${i * 30})`}><rect x="52" y="28" width="212" height="32" rx="16" fill={i % 2 ? "#c97a2b" : "#b5651d"} /><path d="M84 52l16-16M124 52l16-16M164 52l16-16M204 52l16-16" stroke="#fbe3b8" strokeWidth="7" strokeLinecap="round" /></g>)}
  </g>,
  <g key="focaccia">
    <rect x="72" y="52" width="180" height="68" rx="20" fill="#dd9445" />
    {range(10).map((i) => <circle key={i} cx={94 + (i % 5) * 34} cy={72 + Math.floor(i / 5) * 28} r="7" fill={i % 3 ? "#a85a18" : "#2f7a3c"} />)}
  </g>,
];
const bread: Scene = (turn) => (
  <>
    <Back fill={pick(["#a9d2ff", "#f7cf94", "#ffc6ce", "#bfe0c0"], turn)} />
    <rect y="126" width="320" height="54" fill="#7a3f1b" />
    <rect x="58" y="116" width="206" height="16" rx="8" fill="#e2ab6b" />
    {pick(LOAVES, turn >>> 2)}
  </>
);

const PIECES = {
  pawn: "M-26 60h52c0-16-16-18-16-44h7v-9h-9a17 17 0 1 0-16 0h-9v9h7c0 26-16 28-16 44z",
  rook: "M-30 60h60l-8-16V-2h8v-34H16v10H6v-10H-6v10h-10v-10h-14v34h8v46z",
  queen: "M-30 60h60L22 34l16-60-18 26-20-36-20 36-18-26 16 60z",
};
const chess: Scene = (turn, title) => {
  const lost = /losing|queen|draw/i.test(title);
  return (
    <>
      <Back fill={pick(["#7048d8", "#101f45", "#2f9466", "#c51f3a"], turn)} />
      {range(24).map((i) => <rect key={i} x={(i % 8) * 40} y={132 + Math.floor(i / 8) * 24} width="40" height="24" fill={(i + Math.floor(i / 8)) % 2 ? "#f6e3c5" : "#7a4a2a"} />)}
      <path d={pick([PIECES.rook, PIECES.queen, PIECES.pawn], turn >>> 2)} fill="#fff6e6" transform="translate(112 86)" />
      <path d={pick([PIECES.pawn, PIECES.queen, PIECES.rook], turn >>> 3)} fill="#1b1230" transform={lost ? "translate(222 126) rotate(84)" : "translate(214 92)"} />
    </>
  );
};

const fjord: Scene = (turn) => (
  <>
    <Back fill={pick(["#a9d2ff", "#ffd0ab", "#cbb8ff"], turn)} />
    <circle cx={70 + (turn % 5) * 40} cy="40" r="20" fill="#fff3c9" />
    <path d="M-20 134L64 34l66 100zM96 134L186 20l92 114z" fill="#5f83bd" />
    <path d="M64 34l-24 29 13-4 9 11 12-10 11 5zM186 20l-28 35 16-5 10 13 14-12 14 7z" fill="#fff" />
    <path d="M196 134l70-70 74 70z" fill="#1d3b66" />
    <rect y="132" width="320" height="48" fill="#2f77e4" />
    <path d="M20 152h60M130 162h70M220 150h50" stroke="#8db8ff" strokeWidth="4" strokeLinecap="round" />
    <path d="M222 132v-24l19-16 19 16v24z" fill="#c51f3a" /><path d="M217 110l24-21 24 21" fill="none" stroke="#42071a" strokeWidth="6" strokeLinejoin="round" /><rect x="236" y="116" width="10" height="16" fill="#fff" />
  </>
);

const road: Scene = (turn, title) => (
  <>
    <Back fill={/rain/i.test(title) ? "#7f93b8" : pick(["#ffe08a", "#a9d2ff", "#ffc6ce"], turn)} />
    <path d="M-10 118c60-50 110-46 160-14s110 14 190-26v112H-10z" fill="#2f9466" />
    <path d="M118 190c-26-44 92-40 62-74-12-14-20-16-14-30h9c-4 12 8 16 22 30 34 34-34 34 4 74z" fill="#fff4dc" />
    <path d="M212 140l40-54 44 54z" fill="#c2410c" /><path d="M252 86l44 54h-30z" fill="#ff9142" /><path d="M244 140l8-34 10 34z" fill="#42071a" />
    <g fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><circle cx="46" cy="138" r="21" /><circle cx="106" cy="138" r="21" /><path d="M46 138l18-32h30l12 32M64 106l14 32 16-32M46 138h32M58 98h14M94 106l-4-14h12" /></g>
    {/rain/i.test(title) && <path d={range(9).map((i) => `M${20 + i * 36} ${10 + (i % 3) * 14}l-10 26`).join("")} stroke="#dbe8ff" strokeWidth="5" strokeLinecap="round" />}
  </>
);

const NIGHT_THINGS: [RegExp, ReactNode][] = [
  [/washing/i, <g key="washer"><rect x="110" y="24" width="100" height="124" rx="12" fill="#eaf2ff" /><rect x="122" y="34" width="38" height="9" rx="4" fill="#9db7ea" /><circle cx="196" cy="38" r="6" fill="#ff9142" /><circle cx="160" cy="98" r="38" fill="#9db7ea" /><path d="M129 98q16-14 31 0t31 0a31 31 0 0 1-62 0z" fill="#2f77e4" /></g>],
  [/dryer/i, <g key="door"><rect x="122" y="18" width="80" height="140" fill="#ffd166" /><path d="M122 18l54 14v126h-54z" fill="#3a5cc0" /><circle cx="166" cy="98" r="5" fill="#ffd166" /><path d="M122 158h80l40 22H92z" fill="#ffd166" opacity=".35" /></g>],
  [/fan/i, <g key="fan"><circle cx="160" cy="78" r="56" fill="none" stroke="#9db7ea" strokeWidth="6" />{range(3).map((i) => <path key={i} d="M160 78c-30-14-26-46-2-48 20 0 20 30 2 48z" fill="#eaf2ff" transform={`rotate(${i * 120} 160 78)`} />)}<path d="M160 134v26M128 162h64" stroke="#9db7ea" strokeWidth="8" strokeLinecap="round" /></g>],
];
const night: Scene = (_, title) => (
  <>
    <Back fill="#16295a" />
    <path d={range(16).map((i) => `M${(i * 47) % 330} ${(i * 31) % 120}l-9 24`).join("")} stroke="#4b6fc9" strokeWidth="4" strokeLinecap="round" />
    {NIGHT_THINGS.find(([word]) => word.test(title))?.[1] ?? <g transform="translate(82 6) scale(1.56)"><Cloud /></g>}
  </>
);

const boatyard: Scene = (turn, title) => {
  const afloat = /water|float/i.test(title);
  return (
    <>
      <Back fill={pick(["#ffe3bd", "#a9d2ff", "#ffc6ce", "#bfe0c0"], turn)} />
      <rect y="142" width="320" height="38" fill={afloat ? "#2f77e4" : "#a9744a"} />
      <path d="M116 72V36h74l14 36z" fill="#fff" /><path d="M128 46h22v16h-22zM160 46h22v16h-22z" fill="#5f83bd" /><path d="M96 74V12" stroke="#7a3f1b" strokeWidth="6" />
      <path d="M40 72h242c-10 48-48 76-120 76S52 120 40 72z" fill={pick(["#155ac2", "#c51f3a", "#2f9466"], turn >>> 2)} />
      <path d="M46 90h230M56 107h210M74 124h174" stroke="#fff" strokeWidth="3" opacity=".6" />
      {afloat ? <path d="M0 146q20-12 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v34H0z" fill="#5c96f2" /> : <path d="M92 110L70 160M232 110l22 50" stroke="#42261a" strokeWidth="9" strokeLinecap="round" />}
    </>
  );
};

const Record = ({ label }: { label: string }) => (
  <g><circle cx="214" cy="92" r="70" fill="#070b18" />{[58, 46, 34].map((r) => <circle key={r} cx="214" cy="92" r={r} fill="none" stroke="#2b355a" strokeWidth="3" />)}<circle cx="214" cy="92" r="24" fill={label} /><circle cx="214" cy="92" r="5" fill="#fff" /></g>
);
const Cassette = ({ label }: { label: string }) => (
  <g transform="rotate(5 216 90)"><rect x="144" y="46" width="144" height="92" rx="10" fill="#e9eefb" /><rect x="156" y="58" width="120" height="50" rx="6" fill={label} /><rect x="178" y="72" width="76" height="26" rx="13" fill="#070b18" /><circle cx="192" cy="85" r="8" fill="#fff" /><circle cx="240" cy="85" r="8" fill="#fff" /></g>
);
const desk: Scene = (turn) => {
  const Tape = turn % 2 ? Record : Cassette;
  return (
    <>
      <Back fill={pick(["#101f45", "#42071a", "#0f4a33", "#2b1763"], turn >>> 1)} />
      <g transform="translate(6 20) scale(1.42)"><Lamp /></g>
      <Tape label={pick(["#ff9142", "#ee6479", "#5c96f2", "#ffd166"], turn >>> 3)} />
      <rect y="152" width="320" height="28" fill="#5b3016" />
    </>
  );
};

const court: Scene = (turn) => (
  <>
    <Back fill={pick(["#155ac2", "#8a1230", "#2b1763", "#0f4a33"], turn)} />
    <rect y="136" width="320" height="44" fill="#d98b4a" /><path d="M0 148h320M60 136l-24 44M260 136l24 44" stroke="#fff" strokeWidth="4" opacity=".7" />
    <rect x="176" y="14" width="116" height="78" rx="4" fill="#fff" /><rect x="212" y="44" width="44" height="34" fill="none" stroke="#c51f3a" strokeWidth="5" />
    <path d="M206 88l10 42M222 88l4 42M246 88l-4 42M262 88l-10 42M210 104h48M214 118h40" stroke="#dfe7f7" strokeWidth="3" />
    <path d="M202 88h64" stroke="#ff7a1f" strokeWidth="8" strokeLinecap="round" />
    <g transform={`translate(${20 + (turn % 4) * 14} ${14 + (turn % 3) * 12}) scale(1.16)`}><Ball /></g>
  </>
);

const GAME_WORLDS = [["#7fc8ff", "#3da35d", "#7a4a2a"], ["#2b1763", "#ee6479", "#7c0f24"], ["#ffd0ab", "#c2410c", "#5b2205"], ["#bfe8c6", "#2f77e4", "#101f45"]];
const game: Scene = (turn) => {
  const [air, top, soil] = pick(GAME_WORLDS, turn);
  return (
    <>
      <Back fill={air} />
      <g fill="#fff" opacity=".85"><rect x="24" y="26" width="56" height="14" /><rect x="38" y="14" width="28" height="12" /><rect x="164" y="34" width="42" height="12" /></g>
      {range(7).map((i) => { const y = 132 - ((turn >>> (i % 4)) % 3) * 16; return <g key={i}><rect x={i * 46} y={y} width="47" height="90" fill={soil} /><rect x={i * 46} y={y} width="47" height="15" fill={top} /></g>; })}
      {range(3).map((i) => <rect key={i} x={96 + i * 28} y={76 - i * 12} width="15" height="19" rx="6" fill="#ffd166" stroke="#c2410c" strokeWidth="3" />)}
      <g transform="translate(188 46) scale(1.34)"><Paula /></g>
    </>
  );
};

const SCENES: Record<string, Scene> = {
  "Slow Crust Sunday": bread,
  "Rook and Rye": chess,
  "Nine Minute Norwegian": fjord,
  "Two Wheels, One Tent": road,
  "Rain for Small People": night,
  "The Long Splice": boatyard,
  "Late Lamp Radio": desk,
  "Overtime Bench": court,
  "Paula Plays Everything": game,
};

const SHOUTS: Record<string, string> = {
  "My starter died, so we begin again": "RIP",
  "Rye loaf, no mixer": "NO MIXER",
  "What an underproofed crumb looks like": "TOO SOON",
  "Baking in a borrowed oven": "NOT MY OVEN",
  "Focaccia for people who cannot wait": "2 HOURS",
  "Seven flours, one recipe": "7 FLOURS",
  "Why I stopped weighing water": "NO SCALE",
  "Losing on time, a study": "0:01",
  "Endgames with one extra pawn": "+1",
  "I played the same opening 100 times": "100 GAMES",
  "Club night, board four": "BOARD 4",
  "A draw that felt like a win": "½ : ½",
  "Blitz until I drop a queen": "OOPS",
  "Everything I sent home": "MINUS 6 KG",
  "Fixing a spoke with string": "STRING?!",
  "A night behind the petrol station": "2 AM",
  "What I ate for 30 days": "30 DAYS",
  "Rain on a tent, 10 hours": "10 HOURS",
  "Washing machine, 8 hours": "8 HOURS",
  "Buying a boat that does not float": "IT SINKS",
  "Taking out the old engine": "OUT!",
  "Rot, and where it hides": "ROT",
  "Planking, week 3": "WEEK 3",
  "I made the wrong cut": "OH NO",
  "Varnish needs patience": "COAT 9",
  "First time back in the water": "SHE FLOATS",
  "Desk hours, side A": "SIDE A",
  "Desk hours, side B": "SIDE B",
  "Last night in ten minutes": "10 MIN",
  "One play, four angles": "4 ANGLES",
  "Trade talk": "WHO GOES?",
  "Island farm, part 1": "PART 1",
  "Island farm, part 2": "PART 2",
  "Island farm, part 3": "PART 3",
  "I finally read the manual": "PAGE 1",
  "The train game": "CHOO",
  "Boss, attempt 40": "TRY 40",
  "Building a bridge badly": "IT FELL",
};
const NUMBERED = /^(?:Day|Lesson) \d+/;
const PAINTS = [["#ffe14d", INK], ["#ffffff", INK], ["#c51f3a", "#ffffff"], ["#101a33", "#ffffff"]];
const SHOUT_SIZE = 38;

function Shout({ title, turn }: { title: string; turn: number }) {
  const text = SHOUTS[title] ?? title.match(NUMBERED)?.[0].toUpperCase();
  if (!text) return null;
  const [paint, ink] = pick(PAINTS, turn >>> 5);
  return (
    <g transform="translate(12 128) rotate(-4)">
      <rect width={widthOf(text, "display", SHOUT_SIZE) + 22} height="46" rx="6" fill={paint} />
      <text x="11" y="36" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize={SHOUT_SIZE} letterSpacing={`${trackingOf("display")}em`} fill={ink}>{text}</text>
    </g>
  );
}

function sampleCover({ channel, title }: Video): ReactNode {
  const scene = SCENES[channel];
  if (!scene) return null;
  const turn = hashOf(title);
  return <>{scene(turn, title)}<Shout title={title} turn={turn} /></>;
}

export const sampleArt: SampleArt = { cover: sampleCover, face: sampleFace };
