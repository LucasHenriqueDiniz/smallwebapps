import fs from "node:fs";
import { createRequire } from "node:module";
import satori from "satori";
import sharp from "sharp";
import { antMark, PAPERS } from "./logo";
import type { Tone } from "@/data/tool-looks";

/**
 * Social preview cards, rendered to real PNG pixels at build time.
 *
 * They used to be SVG. No consumer of an og:image renders SVG — not Google
 * Search or Discover, not Open Graph, not Twitter/X — so every share of this
 * site went out with no image at all, while the head still declared
 * og:image:width 1200 for a file that had no pixels.
 *
 * satori lays the card out and writes every glyph as a <path>, so the SVG it
 * hands to sharp carries no <text> and needs no font installed on the build
 * machine. sharp then rasterises it. Both run at build time only; nothing here
 * reaches the browser.
 */
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const require = createRequire(import.meta.url);

/**
 * The font ships as a pinned dependency and is read off disk, never fetched
 * over the network during a build. woff, not woff2: satori cannot parse woff2.
 */
function loadFont(weight: 700 | 800) {
  return {
    name: "Bricolage Grotesque",
    data: fs.readFileSync(require.resolve(`@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-${weight}-normal.woff`)),
    weight,
    style: "normal" as const,
  };
}

let fontCache: ReturnType<typeof loadFont>[] | null = null;

function fonts() {
  fontCache ??= [loadFont(700), loadFont(800)];
  return fontCache;
}

/** Minimal React-element shape satori accepts, built without JSX. */
type Node = { type: string; props: { style?: Record<string, unknown>; children?: Node[] | string; src?: string; width?: number; height?: number } };

const node = (style: Record<string, unknown>, children?: Node[] | string): Node => ({
  type: "div",
  props: children === undefined ? { style } : { style, children },
});

const INK = "#101f45";
const GROUND_HEIGHT = 96;
/** How far the feet reach below the top of the ground, so the ant stands on it. */
const FOOTING = 6;

/** The page behind each kind of tool, as on the site. */
const SKIES: Record<Tone, string> = { site: "#d3e4ff", pdf: "#e9e2fc", image: "#fde4d1", tube: "#fde0e4", chat: "#d8f3dc", video: "#cdeef5", audio: "#fbdff0", sheet: "#e6f3c2", mail: "#fbeec2" };

const ant = (tone: Tone, size: number, style: Record<string, unknown> = {}): Node => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">${antMark(INK, PAPERS[tone])}</svg>`;
  return { type: "img", props: { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, width: size, height: size, style } };
};

interface OgCard {
  /** Large headline: what the site does, or the name of the tool. */
  title: string;
  /** Written on the ground. */
  footnote: string;
  tone: Tone;
  /** The files being carried across, from left to right. */
  ants: Tone[];
}

function card({ title, footnote, tone, ants }: OgCard): Node {
  const size = ants.length > 1 ? 166 : 270;
  return node(
    { position: "relative", display: "flex", flexDirection: "column", width: OG_WIDTH, height: OG_HEIGHT, padding: "56px 72px", backgroundColor: SKIES[tone], color: INK, fontFamily: "Bricolage Grotesque" },
    [
      node({ display: "flex", alignItems: "center", fontSize: 38, fontWeight: 700, letterSpacing: -1.1 }, [ant("site", 64, { marginRight: 16 }), node({}, "Small Web Apps")]),
      node({ display: "flex", marginTop: 44, maxWidth: ants.length > 1 ? 1010 : 800, fontSize: 98, fontWeight: 800, lineHeight: 1, letterSpacing: -4 }, title),
      node({ position: "absolute", left: 0, bottom: 0, display: "flex", alignItems: "center", width: OG_WIDTH, height: GROUND_HEIGHT, paddingLeft: 72, backgroundColor: INK, color: "#ffffff", fontSize: 32, fontWeight: 700, letterSpacing: -0.6 }, footnote),
      node({ position: "absolute", right: 72, bottom: GROUND_HEIGHT - FOOTING, display: "flex", gap: 44 }, ants.map((carried) => ant(carried, size))),
    ],
  );
}

/** Renders one 1200x630 PNG. */
export async function renderOgImage(spec: OgCard): Promise<Buffer> {
  const svg = await satori(card(spec) as never, { width: OG_WIDTH, height: OG_HEIGHT, fonts: fonts() });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}

export function ogImageResponse(png: Buffer): Response {
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
