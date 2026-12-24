/**
 * The trip a file makes from the visitor's hand to its result, on the ant's back.
 *
 * The walk is the progress bar: `share` is how much of the work is done, and the
 * ant is that far along. It has a top speed, so a file read in a blink is still
 * seen going in. `arrive` waits for it to get there; `giveBack` sends it home.
 *
 * With less motion asked for, or once the visitor skips it, nothing waits and
 * the panel shows a plain bar.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { departFrom } from "./land";

export type Phase = "rest" | "going" | "inside" | "refused" | "back";

export type TripState = {
  phase: Phase;
  /** What is being carried. */
  name: string;
  label: string;
  /** From 0 to 1. */
  share: number;
  /** How long the ant takes from where it is to there, and how long before it sets off. */
  seconds: number;
  delay: number;
  isPlain: boolean;
  /** Whether the file will not do, on its way back and until the next one. */
  isTurnedDown: boolean;
};

export type Trip = TripState & {
  /** The door it goes in by, and the result comes out of. */
  hole: RefObject<HTMLDivElement | null>;
  /** Picks the file up. Resolves once that is on the screen, so work that holds the page can begin. */
  start: (name: string, label?: string) => Promise<unknown>;
  goTo: (share: number, label?: string) => void;
  /** Walks what is left and goes in, where it stays until `rest`. */
  arrive: (label?: string) => Promise<void>;
  /** Stops, shakes its head, turns round and puts the file down. */
  giveBack: () => Promise<void>;
  /** Back to an empty panel, or to a folded one with the result under it. */
  rest: (isTurnedDown?: boolean) => void;
  skip: () => void;
};

const PICK_UP_S = 0.16;
/** From one end to the other, at top speed. */
const WALK_S = 0.42;
const GO_IN_S = 0.1;
/** Reports of progress come in bursts; each step takes at least this long, so they join up. */
const STEP_S = 0.25;
/** A file turned down at once is still carried this far before it comes back. */
const FAR_ENOUGH = 0.45;
const SHAKE_HEAD_S = 0.32;

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const wait = (seconds: number) => new Promise<void>((resolve) => setTimeout(resolve, seconds * 1000));
const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const AT_REST: TripState = { phase: "rest", name: "", label: "", share: 0, seconds: 0, delay: 0, isPlain: false, isTurnedDown: false };

/** One step of the walk, to know where the ant is without asking the page. */
type Step = { from: number; to: number; startedAt: number; seconds: number };
const placeIn = ({ from, to, startedAt, seconds }: Step, now: number) =>
  seconds === 0 ? to : from + (to - from) * Math.min(1, Math.max(0, now - startedAt) / (seconds * 1000));

export function useTrip(): Trip {
  const [state, setState] = useState(AT_REST);
  const hole = useRef<HTMLDivElement>(null);
  const step = useRef<Step>({ from: 0, to: 0, startedAt: 0, seconds: 0 });
  const isPlain = useRef(false);
  const release = useRef<() => void>(() => {});
  const skipped = useRef(Promise.resolve());

  const walk = useCallback((share: number, atLeast: number, patch: Partial<TripState> = {}) => {
    const now = performance.now();
    const from = placeIn(step.current, now);
    // Setting off again before the file is up would leave it behind.
    const startedAt = Math.max(now, step.current.startedAt);
    const seconds = Math.max(Math.abs(share - from) * WALK_S, atLeast);
    const delay = (startedAt - now) / 1000;
    step.current = { from, to: share, startedAt, seconds };
    setState((old) => ({ ...old, ...patch, share, seconds, delay }));
    return delay + seconds;
  }, []);

  /** Waits, unless the visitor would rather not. */
  const pause = useCallback((seconds: number) => (isPlain.current ? Promise.resolve() : Promise.race([wait(seconds), skipped.current])), []);

  const start = useCallback((name: string, label = "Reading your file") => {
    isPlain.current = prefersStill();
    skipped.current = new Promise((resolve) => { release.current = resolve; });
    step.current = { from: 0, to: 0, startedAt: performance.now() + PICK_UP_S * 1000, seconds: 0 };
    setState({ ...AT_REST, phase: "going", name, label, isPlain: isPlain.current });
    return nextPaint();
  }, []);

  const goTo = useCallback((share: number, label?: string) => {
    walk(share, STEP_S, label === undefined ? {} : { label });
  }, [walk]);

  const arrive = useCallback(async (label?: string) => {
    await pause(walk(1, 0));
    setState((old) => ({ ...old, phase: "inside", label: label ?? old.label }));
    await pause(GO_IN_S);
    departFrom(isPlain.current ? null : hole.current);
  }, [pause, walk]);

  const rest = useCallback((isTurnedDown = false) => {
    step.current = { from: 0, to: 0, startedAt: 0, seconds: 0 };
    setState({ ...AT_REST, isTurnedDown });
  }, []);

  const giveBack = useCallback(async () => {
    await pause(walk(Math.max(FAR_ENOUGH, placeIn(step.current, performance.now())), 0, { label: "Bringing it back", isTurnedDown: true }));
    setState((old) => ({ ...old, phase: "refused" }));
    await pause(SHAKE_HEAD_S);
    await pause(walk(0, 0, { phase: "back" }));
    rest(true);
  }, [pause, rest, walk]);

  const skip = useCallback(() => {
    isPlain.current = true;
    release.current();
    setState((old) => ({ ...old, isPlain: true }));
  }, []);

  const isUnderWay = state.phase !== "rest" && !state.isPlain;
  useEffect(() => {
    if (!isUnderWay) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") skip(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [isUnderWay, skip]);

  return useMemo(() => ({ ...state, hole, start, goTo, arrive, giveBack, rest, skip }), [state, start, goTo, arrive, giveBack, rest, skip]);
}
