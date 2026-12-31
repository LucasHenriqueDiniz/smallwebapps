/**
 * Only the email goes on paper. It is set in a frame of its own, which this page may
 * reach in order to print it. That frame still runs no script, has no web access
 * beyond the pictures already asked for, and is gone at the next print.
 */
import { longDate, personText } from "./format";
import { escapeHtml, frameDocument, type Body } from "./frame";
import type { Mail, Person } from "./model";

const PAPER = `<style>@page { margin: 16mm; } body { padding: 0 !important; } header.swa-head { margin: 0 0 14pt; padding: 0 0 10pt; border-bottom: 1px solid #999; font: 10.5pt/1.5 system-ui, sans-serif; color: #111; } header.swa-head h1 { margin: 0 0 6pt; font-size: 16pt; } header.swa-head p { margin: 0; } pre.swa-text { font: 11pt/1.5 system-ui, sans-serif; white-space: pre-wrap; overflow-wrap: anywhere; }</style>`;

function headOf(mail: Mail, attachments: string[]): string {
  const row = (label: string, value: string) => (value ? `<p><b>${label}:</b> ${escapeHtml(value)}</p>` : "");
  const people = (list: Person[]) => list.map(personText).join(", ");
  return `<header class="swa-head"><h1>${escapeHtml(mail.subject || "(no subject)")}</h1>${row("From", people(mail.from))}${row("To", people(mail.to))}${row("Cc", people(mail.cc))}${row("Bcc", people(mail.bcc))}${row("Date", mail.date ? longDate(mail.date.at) : "")}${mail.details.map(([label, value]) => row(label, value)).join("")}${row("Attachments", attachments.join(", "))}</header>`;
}

type Job = { mail: Mail; attachments: string[]; hasWeb: boolean } & ({ html: Body } | { html: null; text: string });

let frame: HTMLIFrameElement | null = null;

export function printMail(job: Job) {
  const body = job.html ?? { styles: "", body: `<body><pre class="swa-text">${escapeHtml(job.text)}</pre></body>` };
  const title = job.mail.subject || "Email";
  frame?.remove();
  frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin allow-modals");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  // Out of sight, not hidden: a frame that is not displayed prints blank in some browsers.
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0";
  frame.srcdoc = frameDocument({ ...body, styles: body.styles + PAPER }, { hasWeb: job.hasWeb, above: headOf(job.mail, job.attachments), title });
  frame.onload = () => {
    const view = frame?.contentWindow;
    if (!view) return;
    // The browser offers the title of the page as the name of the PDF.
    const before = document.title;
    document.title = title;
    view.addEventListener("afterprint", () => { document.title = before; }, { once: true });
    view.focus();
    view.print();
  };
  document.body.append(frame);
}
