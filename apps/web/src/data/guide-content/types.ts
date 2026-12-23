/** A page a guide takes a claim about someone else's product from. */
export interface GuideSource {
  label: string;
  href: string;
}

/** Drawings and examples a section can show; each is a component in components/guides/figures. */
export type GuideFigure =
  | "recap-window"
  | "entry-to-card"
  | "can-and-cannot"
  | "inside-the-zip"
  | "annotated-entry"
  | "two-formats"
  | "count-funnel"
  | "example-clock"
  | "history-gaps"
  | "network-tab";

/**
 * Text takes two marks: `code` in backticks and [a link](/path/). See
 * lib/inline-markup.ts.
 */
export interface GuideSection {
  heading: string;
  body: string[];
  /** Steps to follow in order. */
  steps?: string[];
  list?: string[];
  figure?: GuideFigure;
  sources?: GuideSource[];
}

export interface GuideContent {
  intro: string;
  /** The whole answer in two or three lines, for someone who reads nothing else. */
  answer?: string[];
  /** A guide that is one ordered procedure. These also feed the HowTo data. */
  points?: string[];
  sections?: GuideSection[];
}
