/**
 * Only the email goes on paper, in a frame of its own that this page may reach. Who
 * sent it and when are written in the page of that frame; the body goes behind a
 * shadow root, where its styles end, inside a box it cannot draw out of. That frame
 * runs no script and is gone at the next print.
 */
import { longDate, personText } from "./format";
import { BASE, escapeHtml, policyOf, type Body } from "./frame";
import type { Mail, Person } from "./model";
import { paperText } from "./text";

const PAPER = `@page { margin: 16mm; } body { margin: 0; background: #fff; color: #111; }
header { margin: 0 0 14pt; padding: 0 0 10pt; border-bottom: 1px solid #999; font: 10.5pt/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }
h1 { margin: 0 0 6pt; font-size: 16pt; } header p { margin: 0; }
/* Paint containment keeps in the box whatever is positioned or pulled out of it. */
.box { position: relative; contain: paint; }`;
const PLAIN = `pre { font: 11pt/1.5 system-ui, sans-serif; }`;
/** A picture that will not come does not hold the print back for longer. */
const LONGEST_WAIT_MS = 5000;

export type Job = { mail: Mail; attachments: string[]; hasWeb: boolean } & ({ html: Body } | { html: null; text: string });

/** The empty page, with the policy of the body frame. */
export const paperPage = ({ mail, hasWeb }: Job) =>
  `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policyOf(hasWeb)}"><meta name="referrer" content="no-referrer"><title>${escapeHtml(mail.subject || "Email")}</title><style>${PAPER}</style></head><body></body></html>`;

function headOf(page: Document, { mail, attachments }: Job): HTMLElement {
  const head = page.createElement("header");
  head.append(Object.assign(page.createElement("h1"), { textContent: mail.subject || "(no subject)" }));
  const people = (list: Person[]) => list.map(personText).join(", ");
  const rows: [string, string][] = [
    ["From", people(mail.from)], ["To", people(mail.to)], ["Cc", people(mail.cc)], ["Bcc", people(mail.bcc)],
    ["Date", mail.date ? longDate(mail.date.at) : ""], ...mail.details, ["Attachments", attachments.join(", ")],
  ];
  for (const [label, value] of rows) {
    if (!value) continue;
    const row = page.createElement("p");
    row.append(Object.assign(page.createElement("b"), { textContent: `${label}: ` }), value);
    head.append(row);
  }
  return head;
}

/**
 * The body as elements of its own, `html` and `body` among them, so that the rules
 * the mail wrote for those still find them behind the shadow root.
 */
function bodyOf(page: Document, job: Job): Node[] {
  const sheet = (css: string) => Object.assign(page.createElement("style"), { textContent: css });
  const root = page.createElement("html");
  const body = page.createElement("body");
  root.append(body);
  const styles = [sheet(BASE), sheet("body { padding: 0 !important; }")];
  if (!job.html) {
    body.append(Object.assign(page.createElement("pre"), { textContent: paperText(job.text) }));
    return [...styles, sheet(PLAIN), root];
  }
  const read = new DOMParser().parseFromString(`<head>${job.html.styles}</head>${job.html.body}`, "text/html");
  for (const { name, value } of read.body.attributes) body.setAttribute(name, value);
  body.append(...[...read.body.childNodes].map((node) => page.importNode(node, true)));
  return [...styles, ...[...read.head.querySelectorAll("style")].map((style) => page.importNode(style, true)), root];
}

/** Fills the empty page. Apart from the frame, so it can be checked on a page of its own. */
export function writePaper(page: Document, job: Job) {
  const box = Object.assign(page.createElement("div"), { className: "box" });
  const host = page.createElement("div");
  box.append(host);
  host.attachShadow({ mode: "open" }).append(...bodyOf(page, job));
  page.body.replaceChildren(headOf(page, job), box);
}

async function picturesReady(page: Document): Promise<void> {
  const images = [...(page.querySelector(".box > div")?.shadowRoot?.querySelectorAll("img") ?? [])];
  const all = Promise.all(images.map((image) => image.decode().catch(() => undefined)));
  await Promise.race([all, new Promise((done) => setTimeout(done, LONGEST_WAIT_MS))]);
}

let frame: HTMLIFrameElement | null = null;

async function print(own: HTMLIFrameElement, job: Job) {
  const view = own.contentWindow;
  if (!view || !own.contentDocument) return;
  writePaper(own.contentDocument, job);
  await picturesReady(own.contentDocument);
  if (frame !== own) return;
  // The browser offers the title of the page as the name of the PDF.
  const before = document.title;
  document.title = job.mail.subject || "Email";
  view.addEventListener("afterprint", () => { document.title = before; }, { once: true });
  view.focus();
  view.print();
}

export function printMail(job: Job) {
  frame?.remove();
  const own = document.createElement("iframe");
  own.setAttribute("sandbox", "allow-same-origin allow-modals");
  own.setAttribute("aria-hidden", "true");
  own.tabIndex = -1;
  // Out of sight, not hidden: a frame that is not displayed prints blank in some browsers.
  own.style.cssText = "position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0";
  own.srcdoc = paperPage(job);
  own.onload = () => void print(own, job);
  frame = own;
  document.body.append(own);
}
