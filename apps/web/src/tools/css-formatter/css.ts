import { CSS_VERBATIM, minifyCss } from "@/tools/simple-utilities/transforms";

/** Moves whitespace only. Strings, URLs and comments come out as they were typed. */
function formatCss(css: string): string {
  // A NUL stands in for each of them while the rules around it are laid out. CSS
  // reads one as U+FFFD, so one in the input is a character nobody typed.
  const verbatim: string[] = [];
  let s = css.replace(/\0/g, "\uFFFD").replace(CSS_VERBATIM, (token) => {
    verbatim.push(token);
    return "\0";
  });

  // Remove existing formatting
  s = s.replace(/\s*\{\s*/g, " {\n  ").replace(/\s*;\s*/g, ";\n  ")
    .replace(/\s*\}\s*/g, "\n}\n").replace(/\n  \n/g, "\n")
    .replace(/  \n\}/g, "\n}").replace(/\n{3,}/g, "\n\n").trim();
  // Fix selector spacing
  s = s.replace(/([^\n{};\0])\n  (?=[^{])/g, "$1\n");
  // What follows a comment on a line of its own lines up with the rule it is in
  s = s.replace(/\0[ \t]*(\n+)[ \t]*(?=[^\s}])/g, (_, lines: string, at: number) => {
    const isInRule = s.lastIndexOf("{", at) > s.lastIndexOf("}", at);
    return `\0${lines}${isInRule ? "  " : ""}`;
  });

  let next = 0;
  return s.replace(/\0/g, () => verbatim[next++]);
}

export type CssMode = "format" | "minify";

export function convertCss(css: string, mode: CssMode): string {
  return mode === "format" ? formatCss(css) : minifyCss(css);
}
