import { minifyHtml } from "@/tools/simple-utilities/transforms";

export type HtmlMode = "format" | "minify";

/** `indent` and `wrapLen` only shape the formatted output. A `wrapLen` of 0 never wraps. */
export async function convertHtml(html: string, mode: HtmlMode, indent: number, wrapLen: number): Promise<string> {
  if (mode === "minify") return minifyHtml(html);

  const { html_beautify } = await import("js-beautify");
  return html_beautify(html, {
    indent_size: indent,
    wrap_line_length: wrapLen,
    preserve_newlines: false,
  });
}
