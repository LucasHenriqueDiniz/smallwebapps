/** The faces of the nine invented channels of the example, each in a box of 100 by 100. */
import type { ReactNode } from "react";

const INK = "#101a33";

type Look = { skin: string; shirt: string; hair?: ReactNode; wears?: ReactNode; mouth?: ReactNode };

const Eyes = ({ y = 46, gap = 7.5, r = 2.5 }: { y?: number; gap?: number; r?: number }) => (
  <g fill={INK}><circle cx={50 - gap} cy={y} r={r} /><circle cx={50 + gap} cy={y} r={r} /></g>
);
const Smile = ({ y = 56 }: { y?: number }) => <path d={`M43 ${y}q7 6.5 14 0`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />;

const Person = ({ skin, shirt, hair, wears, mouth = <Smile /> }: Look) => (
  <>
    {hair}
    <path d="M12 106c1-25 18-33 38-33s37 8 38 33z" fill={shirt} />
    <path d="M42 60h16v13a8 8 0 0 1-16 0z" fill={skin} />
    <path d="M42 64q8 7 16 0v5q-8 6-16 0z" fill="#000" opacity=".14" />
    <ellipse cx="50" cy="46" rx="20" ry="23" fill={skin} />
    <Eyes />
    {mouth}
    {wears}
  </>
);

const Baker = () => (
  <Person
    skin="#f0b88f"
    shirt="#ffffff"
    mouth={<path d="M36 56c4-6 10-6 14-2 4-4 10-4 14 2-5 3-10 3-14 0-4 3-9 3-14 0z" fill="#6b3410" />}
    wears={
      <>
        <path d="M36 106V84h28v22z" fill="#c2410c" />
        <g fill="#fff"><circle cx="35" cy="16" r="11" /><circle cx="50" cy="11" r="13" /><circle cx="65" cy="16" r="11" /><rect x="31" y="17" width="38" height="17" rx="3" /></g>
        <path d="M31 29h38v5H31z" fill="#e3e9f5" />
      </>
    }
  />
);

const Rook = () => (
  <>
    <path d="M20 104h60l-8-17-4-38h9V16H64v10h-8V16H44v10h-8V16H23v33h9l-4 38z" fill="#2b1763" />
    <path d="M23 42h54v7H23zM26 87h48v6H23z" fill="#7048d8" />
    <g fill="#fff"><circle cx="42" cy="62" r="7" /><circle cx="58" cy="62" r="7" /></g>
    <g fill={INK}><circle cx="43.5" cy="63" r="3.2" /><circle cx="56.5" cy="63" r="3.2" /></g>
    <path d="M34 53l13 4M66 53l-13 4M45 76h10" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" />
  </>
);

const Norwegian = () => (
  <Person
    skin="#ffd3b5"
    shirt="#155ac2"
    hair={<g fill="#ffd166"><circle cx="28" cy="52" r="9" /><circle cx="25" cy="66" r="8" /><circle cx="24" cy="79" r="7" /><circle cx="72" cy="52" r="9" /><circle cx="75" cy="66" r="8" /><circle cx="76" cy="79" r="7" /></g>}
    wears={
      <>
        <circle cx="50" cy="9" r="8" fill="#fff" />
        <path d="M27 37c0-31 46-31 46 0z" fill="#c51f3a" />
        <path d="M32 24l6-6 6 6 6-6 6 6 6-6 6 6" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
        <rect x="25" y="31" width="50" height="10" rx="5" fill="#fff" />
        <path d="M22 92l7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      </>
    }
  />
);

const Cyclist = () => (
  <Person
    skin="#a8653a"
    shirt="#ffd166"
    mouth={<path d="M41 56h18c-1 8-17 8-18 0z" fill="#fff" />}
    wears={
      <>
        <path d="M33 40l5 28M67 40l-5 28" stroke={INK} strokeWidth="2" />
        <path d="M26 39c-3-33 51-33 48 0z" fill="#155ac2" />
        <path d="M37 34c0-9 2-15 5-19M50 34V13M63 34c0-9-2-15-5-19" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <rect x="31" y="42" width="38" height="4" rx="2" fill={INK} />
        <path d="M32 42h16v6a8 7 0 0 1-16 0zM52 42h16v6a8 7 0 0 1-16 0z" fill={INK} />
        <path d="M36 50l6-6M56 50l6-6" stroke="#ff9142" strokeWidth="2.4" strokeLinecap="round" />
      </>
    }
  />
);

export const Cloud = () => (
  <>
    <path d="M80 12a13 13 0 1 0 9 20 11 11 0 0 1-9-20z" fill="#ffd166" />
    <g fill="#eaf2ff"><circle cx="31" cy="54" r="17" /><circle cx="51" cy="42" r="22" /><circle cx="71" cy="55" r="16" /><rect x="15" y="52" width="72" height="20" rx="10" /></g>
    <path d="M36 53q5 5 10 0M55 53q5 5 10 0" fill="none" stroke="#16295a" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M48 61q2.5 2.5 5 0" fill="none" stroke="#16295a" strokeWidth="2.4" strokeLinecap="round" />
    <g fill="#ffb3bd"><circle cx="34" cy="60" r="4" /><circle cx="67" cy="60" r="4" /></g>
    <path d="M28 80l-4 10M44 80l-4 10M60 80l-4 10M76 80l-4 10" stroke="#8db8ff" strokeWidth="4" strokeLinecap="round" />
  </>
);

const Boatbuilder = () => (
  <Person
    skin="#e9a981"
    shirt="#ffffff"
    mouth={null}
    wears={
      <>
        <path d="M15 92h70M13 101h74" stroke="#101f45" strokeWidth="5" />
        <path d="M29 44c-1 36 13 42 21 42s22-6 21-42c-4 9-10 7-21 7s-17 2-21-7z" fill="#8f8a83" />
        <path d="M44 60q6 4 12 0" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M28 36c0-26 44-26 44 0z" fill="#101f45" />
        <rect x="23" y="33" width="54" height="7" rx="3.5" fill="#ff9142" />
      </>
    }
  />
);

export const Lamp = () => (
  <>
    <path d="M50 40L2 104h96z" fill="#ffd166" opacity=".28" />
    <path d="M50 46v44M34 92h32" stroke="#8ea4d8" strokeWidth="5" strokeLinecap="round" />
    <circle cx="50" cy="53" r="8" fill="#fff0c2" />
    <path d="M27 52l11-34h24l11 34z" fill="#ff9142" />
    <Eyes y={38} gap={7} r={2.8} />
    <path d="M46 45q4 3.5 8 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
  </>
);

export const Ball = () => (
  <>
    <circle cx="50" cy="54" r="33" fill="#f0803c" />
    <path d="M17 54h66M50 21v66M27 30c14 14 14 34 0 48M73 30c-14 14-14 34 0 48" fill="none" stroke="#5b2205" strokeWidth="2.6" />
    <path d="M20 40c18-9 42-9 60 0l-2.5-9C61 23 39 23 22.5 31z" fill="#fff" />
    <path d="M21 36c18-9 40-9 58 0" fill="none" stroke="#c51f3a" strokeWidth="3" />
    <g fill="#fff"><circle cx="40" cy="54" r="8" /><circle cx="60" cy="54" r="8" /></g>
    <g fill={INK}><circle cx="42" cy="55" r="3.6" /><circle cx="58" cy="55" r="3.6" /></g>
    <path d="M40 71h20" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
  </>
);

const CURLS = [[29, 38, 14], [71, 38, 14], [50, 20, 17], [34, 25, 13], [66, 25, 13], [26, 55, 12], [74, 55, 12], [31, 69, 9], [69, 69, 9]];
export const Paula = () => (
  <Person
    skin="#d9925f"
    shirt="#ffd166"
    hair={<g fill="#3b1d12">{CURLS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>}
    mouth={<><path d="M41 54h18c0 11-18 11-18 0z" fill="#7c0f24" /><path d="M43 54h14v3H43z" fill="#fff" /></>}
    wears={
      <>
        <g fill="#3b1d12"><circle cx="40" cy="27" r="9" /><circle cx="52" cy="24" r="9" /><circle cx="62" cy="29" r="8" /></g>
        <path d="M24 46c0-40 52-40 52 0" fill="none" stroke="#7048d8" strokeWidth="6" />
        <rect x="19" y="40" width="11" height="20" rx="5" fill="#7048d8" /><rect x="70" y="40" width="11" height="20" rx="5" fill="#7048d8" />
      </>
    }
  />
);

const FACES: Record<string, [back: string, Drawing: () => ReactNode]> = {
  "Slow Crust Sunday": ["#ffe08a", Baker],
  "Rook and Rye": ["#cbb8ff", Rook],
  "Nine Minute Norwegian": ["#a9d2ff", Norwegian],
  "Two Wheels, One Tent": ["#ff9142", Cyclist],
  "Rain for Small People": ["#2f4fa3", Cloud],
  "The Long Splice": ["#bfe8c6", Boatbuilder],
  "Late Lamp Radio": ["#16295a", Lamp],
  "Overtime Bench": ["#1f8a5b", Ball],
  "Paula Plays Everything": ["#ffa3b1", Paula],
};

export function sampleFace(channel: string): ReactNode {
  const face = FACES[channel];
  if (!face) return null;
  const [back, Drawing] = face;
  return <><rect width="100" height="100" fill={back} /><Drawing /></>;
}
