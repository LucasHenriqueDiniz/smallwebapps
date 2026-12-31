/**
 * The mark: an ant carrying a file, the way each tool does one job on yours.
 *
 * Kept as SVG text because several things draw it: the page, the icon files, the
 * share cards and the tab. A tab gives it 16 pixels, where six legs and two
 * antennae turn to noise, so that size has a drawing of its own.
 *
 * `antRig` is the same ant in parts that `styles/ant.css` can move. At rest the
 * two are the same picture.
 */
type Paper = { page: string; fold: string };

/** The page in the ant's grip. Orange is the mark; the others say what kind of file. */
export const PAPERS = {
  site: { page: "#ff9142", fold: "#ffd9b8" },
  pdf: { page: "#6a3fd0", fold: "#cbb8ff" },
  image: { page: "#ff9142", fold: "#ffd9b8" },
  tube: { page: "#c51f3a", fold: "#ffb3bf" },
  chat: { page: "#1f7f42", fold: "#a9e4bc" },
  video: { page: "#0d7489", fold: "#a5e3ef" },
  audio: { page: "#b01e7c", fold: "#ffc4e6" },
  sheet: { page: "#55780c", fold: "#d3ea95" },
  mail: { page: "#8f6400", fold: "#ffe08a" },
} satisfies Record<string, Paper>;

const page = ({ page: fill, fold }: Paper) =>
  `<g transform="rotate(-9 22 18)"><path d="M11 1H27L38 12V31a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" fill="${fill}"/><path d="M27 1L38 12H30a3 3 0 0 1-3-3z" fill="${fold}"/></g>`;
const TRUNK = `<ellipse cx="15.5" cy="44.5" rx="14" ry="10.5"/><ellipse cx="33" cy="45" rx="8" ry="6.5"/>`;
/** The eye is a hole, so whatever is behind shows through it. */
const HEAD = `<path fill-rule="evenodd" d="M39 41a11 11 0 1 0 22 0a11 11 0 1 0-22 0zM50.5 39a3 3 0 1 0 6 0a3 3 0 1 0-6 0z"/>`;

/** Each leg from its hip, and each feeler from the head: what they turn around. */
const LEGS = [["M26 47L19 61", "26px 47px"], ["M33 48V61", "33px 48px"], ["M39 46L47 61", "39px 46px"]] as const;
const FEELERS = [["M48 34L49 22", "48px 34px"], ["M56 33L61 25", "56px 33px"]] as const;

/** In a box of 64. */
export const antMark = (ink: string, paper: Paper = PAPERS.site) => `
${page(paper)}
<path d="${[...LEGS, ...FEELERS].map(([d]) => d).join("")}" stroke="${ink}" stroke-width="4.4" stroke-linecap="round" fill="none"/>
<g fill="${ink}">${TRUNK}${HEAD}</g>`;

const limbs = (kind: string, parts: readonly (readonly [string, string])[]) =>
  parts.map(([d, origin]) => `<path class="${kind}" d="${d}" style="transform-origin:${origin}"/>`).join("");

/**
 * The ant in the colour of the text around it, in parts. The far legs lie right
 * behind the near ones until it walks. Without a paper its back is free.
 */
export const antRig = (paper: Paper | null = PAPERS.site) => `
<g class="ant-whole">${paper ? `<g class="ant-load">${page(paper)}</g>` : ""}
<g stroke="currentColor" stroke-width="4.4" stroke-linecap="round" fill="none">${limbs("ant-leg ant-far", LEGS)}${limbs("ant-leg", LEGS)}</g>
<g fill="currentColor">${TRUNK}</g>
<g class="ant-head"><g stroke="currentColor" stroke-width="4.4" stroke-linecap="round" fill="none">${limbs("ant-feeler", FEELERS)}</g><g fill="currentColor">${HEAD}<ellipse class="ant-lid" cx="53.5" cy="39" rx="3.4" ry="3.4"/></g></g></g>`;

/** For 16 pixels, in a box of 16: a larger page, two legs, one antenna, every edge on a whole pixel. */
export const antTab = (ink: string, { page: fill, fold }: Paper = PAPERS.site) => `
<path d="M1 0H8L11 3V8H0V1a1 1 0 0 1 1-1z" fill="${fill}"/><path d="M8 0L11 3H8z" fill="${fold}"/>
<g fill="${ink}"><rect y="9" width="6" height="5" rx="2.5"/><path d="M5 11H9V13H5zM2 13H4V16H2zM7 12H9V16H7z"/><path fill-rule="evenodd" d="M12 8h1a3 3 0 0 1 3 3v0a3 3 0 0 1-3 3h-1a3 3 0 0 1-3-3v0a3 3 0 0 1 3-3zM13 10V11.6H14.6V10z"/></g>
<path d="M13 9V5.5L15.4 4" stroke="${ink}" stroke-width="1.6" fill="none"/>`;
