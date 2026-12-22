import { cp, readdir, readFile, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/** Image decoders, and the character maps of East Asian PDFs that embed none. */
const FOLDERS = ["wasm", "cmaps"];

/**
 * Copies what pdf.js loads on demand from the installed `pdfjs-dist` to
 * `/pdfjs/{version}/`, where `src/lib/open-pdf.ts` tells pdf.js to look.
 *
 * Bundling cannot do this: pdf.js joins a folder and a file name at run time, so
 * the names must survive the build. The version is in the path because `_headers`
 * lets browsers keep these files for a year, and an upgrade has to be a new URL.
 */
export async function publishPdfjsAssets(publicDir: string): Promise<void> {
  const manifest = createRequire(import.meta.url).resolve("pdfjs-dist/package.json");
  const { version } = JSON.parse(await readFile(manifest, "utf8")) as { version: string };

  const root = path.join(publicDir, "pdfjs");
  const published = await readdir(root).catch(() => []);
  const outdated = published.filter((name) => name !== version);
  await Promise.all(outdated.map((name) => rm(path.join(root, name), { recursive: true })));

  await Promise.all(
    FOLDERS.map((folder) =>
      cp(path.join(path.dirname(manifest), folder), path.join(root, version, folder), { recursive: true }),
    ),
  );
}

/** `public/` is the one folder that both `astro dev` and `astro build` serve as is. */
export function pdfjsAssets(): AstroIntegration {
  return {
    name: "pdfjs-assets",
    hooks: {
      "astro:config:setup": ({ config }) => publishPdfjsAssets(fileURLToPath(config.publicDir)),
    },
  };
}
