import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { follow } from "./follow";

/** A tab that is not being looked at is given no animation frames. */
beforeAll(() => {
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
});
afterAll(() => vi.unstubAllGlobals());

class Player extends EventTarget {
  currentTime = 0;
  paused = true;
  error = null;
  pause() {
    this.paused = true;
    this.dispatchEvent(new Event("pause"));
  }
  play() {
    this.paused = false;
    this.dispatchEvent(new Event("play"));
  }
}

function watched() {
  const media = new Player();
  const stopAt: { current: number | null } = { current: null };
  const shown = { time: 0, isPlaying: false };
  const show = { time: (seconds: number) => { shown.time = seconds; }, playing: (isPlaying: boolean) => { shown.isPlaying = isPlaying; }, canPlay: () => undefined };
  const attach = (next: Player) => follow(next as unknown as HTMLMediaElement, stopAt, show);
  return { media, stopAt, shown, attach, letGo: attach(media) };
}

describe("follow", () => {
  it("stops at the end of the piece in a background tab, where only timeupdate comes", () => {
    const { media, stopAt, shown } = watched();
    media.play();
    stopAt.current = 2;
    media.currentTime = 2.2;
    media.dispatchEvent(new Event("timeupdate"));
    expect([media.paused, media.currentTime, shown.time, shown.isPlaying]).toEqual([true, 2, 2, false]);
  });

  it("forgets that the last file was playing when another takes its place", () => {
    const { media, stopAt, shown, attach, letGo } = watched();
    media.play();
    stopAt.current = 2;
    letGo();
    attach(new Player());
    expect([shown.isPlaying, stopAt.current]).toEqual([false, null]);
  });
});
