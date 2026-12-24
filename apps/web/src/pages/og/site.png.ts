import type { APIRoute } from "astro";
import { ogImageResponse, renderOgImage } from "@/lib/og-image";

export const GET: APIRoute = async () => {
  const png = await renderOgImage({
    title: "File tools that never upload your files",
    footnote: "PDFs, images and YouTube history. Free, no account.",
    tone: "site",
    ants: ["pdf", "image", "tube"],
  });
  return ogImageResponse(png);
};
