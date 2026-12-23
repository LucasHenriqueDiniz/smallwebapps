/** The image is drawn mirrored first and turned after, by `rotation` degrees clockwise. */
export interface Orientation {
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

export const UPRIGHT: Orientation = { rotation: 0, flipH: false, flipV: false };

/**
 * Mirrors what is on screen. With the image on its side, left and right of the
 * screen are top and bottom of the image, so the other flag is the one to change.
 */
export function flip(orientation: Orientation, axis: "horizontal" | "vertical"): Orientation {
  const onItsSide = orientation.rotation % 180 !== 0;
  const flag = (axis === "horizontal") === onItsSide ? "flipV" : "flipH";
  return { ...orientation, [flag]: !orientation[flag] };
}

export function rotate(orientation: Orientation, degrees: number): Orientation {
  return { ...orientation, rotation: orientation.rotation + degrees };
}
