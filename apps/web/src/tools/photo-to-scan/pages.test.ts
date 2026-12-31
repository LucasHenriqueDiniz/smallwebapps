import { afterEach, expect, it, vi } from "vitest";
import { openPage } from "./pages";

vi.mock("@/lib/picture", () => ({ openPicture: async () => ({ width: 3000, height: 4000, close: () => {} }) }));
vi.mock("./scanner", () => ({ findSheet: async () => ({ quad: [], isSure: false }), flatten: async () => null }));
afterEach(() => vi.unstubAllGlobals());

it("gives back every canvas it drew on", async () => {
  const canvases: { width: number; height: number }[] = [];
  const context = { drawImage: () => {}, getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4), width, height }) };
  vi.stubGlobal("document", { createElement: () => { const canvas = { width: 0, height: 0, getContext: () => context }; canvases.push(canvas); return canvas; } });
  vi.stubGlobal("createImageBitmap", async () => ({ close: () => {} }));
  await openPage(new File([], "page.jpg"), 1);
  expect(canvases.length).toBe(2);
  expect(canvases.map((canvas) => canvas.width)).toEqual([0, 0]);
});
