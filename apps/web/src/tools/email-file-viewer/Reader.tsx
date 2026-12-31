import { useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { Attachments } from "./Attachments";
import { BodyView } from "./BodyView";
import { splitParts } from "./inline";
import { MailHeader } from "./MailHeader";
import type { Mail, Part } from "./model";
import { openEntry } from "./open-file";

/** One message, and the messages opened out of it, with a way back. */
export function Reader({ mail: first }: { mail: Mail }) {
  const [trail, setTrail] = useState<Mail[]>([first]);
  const [problem, setProblem] = useState("");
  /** Goes up with every step, so a message that opens late is thrown away. */
  const round = useRef(0);
  const top = useRef<HTMLElement>(null);
  const mail = trail[trail.length - 1];
  /** Which pictures the body of a mail showed, known once it has been cleaned. */
  const [seen, setSeen] = useState<{ mail: Mail; shown: ReadonlySet<string> } | null>(null);
  const shown = seen?.mail === mail ? seen.shown : null;
  const parts = useMemo(() => splitParts(mail.parts, shown ?? new Set()), [mail, shown]);
  // Until then a picture the body may use is not listed and taken back a moment later.
  const isSorting = Boolean(mail.html) && !shown && mail.parts.some((part) => part.contentId);
  /** A winmail.dat is opened for its files, so they come first. */
  const filesFirst = mail.kind === "tnef";

  const show = (next: Mail[]) => {
    setProblem("");
    setTrail(next);
    top.current?.scrollIntoView({ block: "nearest" });
  };

  async function open(part: Part) {
    const mine = ++round.current;
    const entry = await openEntry(part.name, part.read);
    if (mine !== round.current) return;
    if (entry.mail) show([...trail, entry.mail]);
    else setProblem(`${part.name}: ${entry.problem}`);
  }

  const attachments = !isSorting && parts.length > 0 && <Attachments key={`parts-${trail.length}`} parts={parts} onOpen={(part) => void open(part)} />;

  return (
    <article ref={top} data-result className="mail-sheet">
      {trail.length > 1 && (
        <button type="button" className="btn btn-quiet mail-back" onClick={() => { round.current++; show(trail.slice(0, -1)); }}>
          <ArrowLeft size={18} aria-hidden="true" />Back to {trail[trail.length - 2].subject || "the email before"}
        </button>
      )}
      <MailHeader mail={mail} />
      {mail.isCut && <p role="alert" className="mail-problem">This file was cut short. Some of it is missing.</p>}
      {problem && <p role="alert" className="mail-problem">{problem}</p>}
      {filesFirst && attachments}
      {(mail.html || mail.text) && <BodyView key={`body-${trail.length}`} mail={mail} onShown={(found) => setSeen({ mail, shown: found })} />}
      {filesFirst && parts.length === 0 && !mail.html && !mail.text && <p>There are no files and no words in this winmail.dat.</p>}
      {!filesFirst && attachments}
      {mail.headers.length > 0 && (
        <details className="mail-fold">
          <summary><ChevronDown size={18} aria-hidden="true" />See the headers</summary>
          <pre tabIndex={0}>{mail.headers.join("\n")}</pre>
        </details>
      )}
    </article>
  );
}
