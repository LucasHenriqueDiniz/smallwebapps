/** The finished photo, with the two lines carried over so the head can be checked against them. */
import { useEffect, useRef } from "react";
import { drawCrop } from "./draw";
import { onOutput, type Frame, type Point } from "./geometry";

type Props = { picture: ImageBitmap; frame: Frame; shape: number; top: Point; chin: Point; measure: string | null };

/** Drawn at this many pixels across, whatever the finished photo has. */
const ACROSS = 640;

export function Preview({ picture, frame, shape, top, chin, measure }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = Math.min(ACROSS, ACROSS * shape);
  const height = width / shape;

  useEffect(() => {
    const element = canvas.current!;
    const request = requestAnimationFrame(() => {
      Object.assign(element, { width: Math.round(width), height: Math.round(height) });
      drawCrop(element, picture, frame);
    });
    return () => cancelAnimationFrame(request);
  }, [picture, frame, width, height]);

  const down = (point: Point) => `${onOutput(point, frame, width, height).y / height * 100}%`;

  return (
    <figure className="pp-preview">
      <div style={{ aspectRatio: shape }}>
        <canvas ref={canvas} role="img" aria-label="The photo as it will come out" />
        <i style={{ top: down(top) }} aria-hidden="true" />
        <i style={{ top: down(chin) }} aria-hidden="true" />
      </div>
      {measure && <figcaption>{measure}</figcaption>}
    </figure>
  );
}
