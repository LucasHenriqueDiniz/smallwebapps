/** Keeps the page in step with a player, and stops it where the piece ends. Returns how to let go of it. */

export type Shown = { time: (seconds: number) => void; playing: (isPlaying: boolean) => void; canPlay: (canPlay: boolean) => void };

export function follow(media: HTMLMediaElement, stopAt: { current: number | null }, show: Shown): () => void {
  let frame = 0;
  // Whatever the last one was doing ended with it.
  stopAt.current = null;
  show.playing(false);
  show.time(0);
  show.canPlay(!media.error);
  const reach = () => {
    if (stopAt.current !== null && media.currentTime >= stopAt.current) {
      const end = stopAt.current;
      stopAt.current = null;
      media.pause();
      media.currentTime = end;
    }
    show.time(media.currentTime);
  };
  const tick = () => {
    reach();
    if (!media.paused) frame = requestAnimationFrame(tick);
  };
  const on: Record<string, () => void> = {
    play: () => { show.playing(true); frame = requestAnimationFrame(tick); },
    pause: () => { show.playing(false); stopAt.current = null; },
    seeked: () => show.time(media.currentTime),
    // A tab that is not being looked at gets no frames, only this.
    timeupdate: reach,
    error: () => show.canPlay(false),
  };
  for (const [name, run] of Object.entries(on)) media.addEventListener(name, run);
  return () => {
    cancelAnimationFrame(frame);
    for (const [name, run] of Object.entries(on)) media.removeEventListener(name, run);
  };
}
