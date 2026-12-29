/** The ant under way with the visitor's file: the ground, the way in, and how far it got. */
import type { CSSProperties, RefObject } from "react";
import { Ant } from "@/components/site/Ant";
import { FileObject, type FileObjectKind } from "@/components/site/FileObject";
import type { Trip } from "./use-trip";

/** An anthill with a door. The ant goes in at its foot, and the result comes out of the same door. */
const Hole = ({ box }: { box: RefObject<HTMLDivElement | null> }) => (
  <div className="trip-hole" ref={box}>
    <svg viewBox="0 0 120 92" aria-hidden="true">
      <path d="M0 92C14 88 24 62 34 38 42 17 50 6 60 6s20 10 28 30c9 24 18 52 32 56z" fill="var(--tone)" />
      <circle cx="80" cy="50" r="4" fill="var(--tone-soft)" opacity=".5" /><circle cx="93" cy="74" r="5" fill="var(--tone-soft)" opacity=".5" /><circle cx="60" cy="22" r="3.5" fill="var(--tone-soft)" opacity=".5" />
      <path d="M26 92V72a24 24 0 0 1 48 0v20z" fill="#101a33" />
    </svg>
  </div>
);

type Props = { kind: FileObjectKind; trip: Trip };

export function TripScene({ kind, trip: { phase, share, seconds, delay, hole } }: Props) {
  const walk = { "--share": share, "--seconds": `${seconds}s`, "--delay": `${delay}s` } as CSSProperties;
  return (
    <div className="trip" data-phase={phase} aria-hidden="true">
      <Hole box={hole} />
      <div className="trip-way">
        <div className="trip-porter" style={walk}>
          <div className="trip-turn" data-ant={phase === "refused" ? "no" : "walk"}>
            <div className={`trip-file is-${kind}`} data-actor><FileObject kind={kind} /></div>
            <div className="trip-ant" data-actor><Ant size={96} load={null} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}
