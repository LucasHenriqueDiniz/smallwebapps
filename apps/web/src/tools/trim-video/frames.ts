/** A row of frames from a stretch of the video, drawn into one canvas. */
import type { InputVideoTrack } from "mediabunny";
import { load } from "./open-video";

export const FRAMES = 10;
const [CELL_WIDTH, HEIGHT] = [144, 96];

export async function drawFrames(canvas: HTMLCanvasElement, track: InputVideoTrack, from: number, to: number, isLate: () => boolean): Promise<void> {
  const { CanvasSink } = await load();
  const sink = new CanvasSink(track, { width: CELL_WIDTH * 2, poolSize: 1 });
  canvas.width = CELL_WIDTH * FRAMES;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  const times = Array.from({ length: FRAMES }, (_, i) => from + ((i + 0.5) / FRAMES) * (to - from));
  let cell = 0;
  for await (const frame of sink.canvasesAtTimestamps(times)) {
    if (isLate()) return;
    if (frame) {
      const { width, height } = frame.canvas;
      // Fills the cell and crops what does not fit, so tall phone videos are not squashed.
      const scale = Math.max(CELL_WIDTH / width, HEIGHT / height);
      const [sourceWidth, sourceHeight] = [CELL_WIDTH / scale, HEIGHT / scale];
      context.drawImage(frame.canvas, (width - sourceWidth) / 2, (height - sourceHeight) / 2, sourceWidth, sourceHeight, cell * CELL_WIDTH, 0, CELL_WIDTH, HEIGHT);
    }
    cell++;
  }
}
