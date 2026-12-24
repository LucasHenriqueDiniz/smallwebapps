import type { APIRoute } from "astro";
import { apps } from "@/data/apps";
import { toolLook } from "@/data/tool-looks";
import { ogImageResponse, renderOgImage } from "@/lib/og-image";

export function getStaticPaths() {
  return apps.map((app) => ({ params: { slug: app.slug }, props: { app } }));
}

export const GET: APIRoute = async ({ props }) => {
  const { app } = props as { app: (typeof apps)[number] };
  const { tone } = toolLook(app);
  const png = await renderOgImage({ title: app.name, footnote: "Free, in your browser, no upload.", tone, ants: [tone] });
  return ogImageResponse(png);
};
