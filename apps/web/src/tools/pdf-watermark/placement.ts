type Box = { x: number; y: number; width: number; height: number };
type TextSize = { width: number; height: number };

/**
 * Where to start a line of text so that it is centered on the visible part of
 * the page and leans `clockwise` degrees on screen, as it does in the preview.
 *
 * `visible` is the crop box, which may start anywhere. `pageRotation` is /Rotate:
 * the viewer turns the page clockwise after the text is drawn, and PDF angles
 * count the other way round.
 */
export function placeWatermark(visible: Box, pageRotation: number, text: TextSize, clockwise: number) {
  const rotation = pageRotation - clockwise;
  const radians = (rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  return {
    x: visible.x + visible.width / 2 - (text.width * cos - text.height * sin) / 2,
    y: visible.y + visible.height / 2 - (text.width * sin + text.height * cos) / 2,
    rotation,
  };
}
