/** The loudness of one stretch, as round bars in the colour of the tool. The piece being kept is strong. */
import { useEffect, useRef } from "react";
import type { Piece } from "@/components/tools/piece/piece";
import { barsOf } from "./peaks";

const [BAR, GAP] = [3, 2];
const PALE = 0.35;

type Props = { peaks: Float32Array | null; loudest: number; from: number; to: number; piece: Piece };

export function Waveform({ peaks, loudest, from, to, piece }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = canvas.current!;
    function draw() {
      const { clientWidth: width, clientHeight: height } = target;
      const dots = window.devicePixelRatio || 1;
      target.width = Math.round(width * dots);
      target.height = Math.round(height * dots);
      const context = target.getContext("2d")!;
      context.scale(dots, dots);
      context.fillStyle = getComputedStyle(target).color;
      const count = Math.max(1, Math.floor(width / (BAR + GAP)));
      // Without the sound read there is still a strip to take hold of: level bars.
      const bars = peaks ? barsOf(peaks, from, to, count, loudest) : Array<number>(count).fill(0.25);
      bars.forEach((bar, i) => {
        const time = from + ((i + 0.5) / count) * (to - from);
        context.globalAlpha = time >= piece.start && time <= piece.end ? 1 : PALE;
        const tall = Math.max(BAR, bar * (height - 10));
        context.beginPath();
        context.roundRect?.(i * (BAR + GAP) + 1, (height - tall) / 2, BAR, tall, BAR / 2);
        if (!context.roundRect) context.rect(i * (BAR + GAP) + 1, (height - tall) / 2, BAR, tall);
        context.fill();
      });
    }
    draw();
    const sizes = new ResizeObserver(draw);
    sizes.observe(target);
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      sizes.disconnect();
      theme.disconnect();
    };
  }, [peaks, loudest, from, to, piece.start, piece.end]);

  return <canvas ref={canvas} className="waveform" aria-hidden="true" />;
}
