/**
 * Cut-paper drawings for a channel that has no picture: a video cover of 320 by
 * 180, and a face cropped from the middle of it. The name picks the paper and
 * the motif, so a channel looks the same in every list and in every year; the
 * title only shifts the drawing, so two videos of one channel are not twins.
 */
import type { ReactNode } from "react";

type Paper = { back: string; far: string; near: string; spot: string };
/** `at` gives the drawing its numbers, each from 0 to 1, the same ones every time. */
type Motif = (paper: Paper, at: (place: number) => number) => ReactNode;

const PAPERS: Paper[] = [
  { back: "#a9d2ff", far: "#2f77e4", near: "#101f45", spot: "#ff9142" },
  { back: "#ffd0ab", far: "#e2606f", near: "#7c0f24", spot: "#fff3e0" },
  { back: "#ffe08a", far: "#ff9142", near: "#b93a12", spot: "#ffffff" },
  { back: "#16295a", far: "#3a5cc0", near: "#0a1430", spot: "#ffd166" },
  { back: "#cbb8ff", far: "#7048d8", near: "#2b1763", spot: "#ffd166" },
  { back: "#bfe8c6", far: "#2f9466", near: "#0f4a33", spot: "#ffe08a" },
  { back: "#fff0d9", far: "#2f77e4", near: "#c51f3a", spot: "#ffb03b" },
  { back: "#ffc6ce", far: "#ee6479", near: "#8a1230", spot: "#ffffff" },
  { back: "#0f4a33", far: "#2f9466", near: "#062318", spot: "#ffc6ce" },
  { back: "#c51f3a", far: "#8a1230", near: "#42071a", spot: "#ffd0ab" },
];

const range = (length: number) => Array.from({ length }, (_, i) => i);

const hills: Motif = ({ far, near, spot }, at) => (
  <>
    <circle cx={110 + at(1) * 100} cy="66" r="34" fill={spot} />
    <path d="M-10 128c50-46 96-44 140-12s110 20 200-30v104H-10z" fill={far} />
    <path d="M-10 160c60-34 120-30 170-10s90 10 170-20v60H-10z" fill={near} />
  </>
);

const arches: Motif = ({ far, near, spot, back }, at) => {
  const x = 140 + at(1) * 40;
  return [[132, near], [102, far], [72, spot], [42, back]].map(([r, fill]) => <circle key={r} cx={x} cy="186" r={r} fill={String(fill)} />);
};

const waves: Motif = ({ far, near, spot }, at) => (
  <>
    <circle cx={90 + at(1) * 140} cy="54" r="28" fill={spot} />
    {range(3).map((row) => (
      <g key={row} fill={row % 2 ? far : near} transform={`translate(${row * 26 - at(2) * 40} ${row * 36})`}>
        {range(8).map((i) => <circle key={i} cx={i * 52} cy="126" r="26" />)}
        <rect x="-60" y="126" width="480" height="80" />
      </g>
    ))}
  </>
);

const town: Motif = ({ far, near, spot, back }, at) => (
  <>
    <circle cx={104 + at(1) * 110} cy="50" r="26" fill={spot} />
    <circle cx={116 + at(1) * 110} cy="42" r="23" fill={back} />
    {range(7).map((i) => {
      const height = 48 + at(i + 2) * 66;
      return (
        <g key={i} transform={`translate(${i * 47 - 4} ${180 - height})`}>
          <rect width="47" height={height} fill={i % 2 ? far : near} />
          <rect x="12" y="14" width="9" height="12" fill={spot} />
          <rect x="27" y="34" width="9" height="12" fill={at(i + 9) > 0.4 ? spot : back} />
        </g>
      );
    })}
  </>
);

const flower: Motif = ({ far, near, spot }, at) => {
  const petals = 7 + Math.floor(at(1) * 4);
  return (
    <>
      {range(petals).map((i) => <ellipse key={i} cx="160" cy="42" rx="20" ry="44" fill={i % 2 ? far : near} transform={`rotate(${(i * 360) / petals + at(2) * 40} 160 90)`} />)}
      <circle cx="160" cy="90" r="25" fill={spot} />
    </>
  );
};

const rays: Motif = ({ far, near, spot }, at) => (
  <>
    {range(9).map((i) => <path key={i} d="M160 96L146-150h28z" fill={far} transform={`rotate(${i * 40 + at(1) * 40} 160 96) scale(1.7 1) translate(-66 0)`} />)}
    <circle cx="160" cy="96" r="46" fill={near} />
    <circle cx="160" cy="96" r="24" fill={spot} />
  </>
);

const peaks: Motif = ({ far, near, spot }, at) => (
  <>
    <circle cx={200 + at(1) * 60} cy="44" r="21" fill={spot} />
    <path d={`M30 190L${112 + at(2) * 24} 46 230 190z`} fill={far} />
    <path d={`M120 190L${196 + at(3) * 20} 74 312 190z`} fill={near} />
    <path d={`M${196 + at(3) * 20} 74l-22 34 14-6 9 10 11-11 12 7z`} fill={spot} />
  </>
);

const TILE = 60;
const tiles: Motif = ({ far, near, spot }, at) =>
  range(18).map((i) => (
    <path
      key={i}
      d={`M0 0h${TILE}a${TILE} ${TILE} 0 0 1-${TILE} ${TILE}z`}
      fill={[far, near, spot][Math.floor(at(i) * 3)]}
      transform={`translate(${(i % 6) * TILE - 20} ${Math.floor(i / 6) * TILE}) rotate(${Math.floor(at(i + 20) * 4) * 90} ${TILE / 2} ${TILE / 2})`}
    />
  ));

const leaf: Motif = ({ far, near, spot }, at) => (
  <g transform={`rotate(${at(1) * 50 - 25} 160 90)`}>
    <path d="M160 204C74 150 82 44 160-22c78 66 86 172 0 226z" fill={far} />
    <path d="M160 204C160 150 160 44 160-22c78 66 86 172 0 226z" fill={near} />
    {range(5).map((i) => <path key={i} d={`M160 ${166 - i * 30}l-34-26M160 ${166 - i * 30}l34-26`} stroke={spot} strokeWidth="5" strokeLinecap="round" />)}
  </g>
);

const shelf: Motif = ({ far, near, spot }, at) => (
  <>
    {range(5).map((i) => {
      const width = 90 + at(i + 1) * 110;
      return <rect key={i} x={160 - width / 2 + at(i + 7) * 24 - 12} y={18 + i * 30} width={width} height="27" rx="7" fill={[near, far, spot][i % 3]} />;
    })}
  </>
);

const MOTIFS = [hills, arches, waves, town, flower, rays, peaks, tiles, leaf, shelf];

/** FNV-1a: small, and spreads names that differ by one letter. */
export function hashOf(text: string): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16_777_619);
  return (hash ^ (hash >>> 15)) >>> 0;
}

const numbersFrom = (seed: number) => (place: number) => (Math.imul(seed ^ (place * 2_654_435_761), 48_271) >>> 8) / 16_777_216;

export function HouseCover({ channel, title = "" }: { channel: string; title?: string }) {
  const name = hashOf(channel);
  const paper = PAPERS[name % PAPERS.length];
  const motif = MOTIFS[Math.floor(name / PAPERS.length) % MOTIFS.length];
  return (
    <>
      <rect width="320" height="180" fill={paper.back} />
      {motif(paper, numbersFrom(hashOf(channel + title)))}
    </>
  );
}

/** The middle of the channel's cover, in a square of 100. */
export const HouseFace = ({ channel }: { channel: string }) => (
  <g transform="scale(.5556) translate(-70 0)"><HouseCover channel={channel} /></g>
);
