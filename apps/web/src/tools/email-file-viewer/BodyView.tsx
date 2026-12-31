import { useEffect, useState } from "react";
import { Image as ImageIcon, Link2, Maximize2, Minimize2, Printer } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import { LOAD_FAILED } from "@/lib/load-failed";
import { cleanHtml, type Cleaned } from "./clean";
import { frameDocument } from "./frame";
import { inliner, picturesOf, splitParts } from "./inline";
import type { Mail } from "./model";
import { printMail } from "./print";
import { TextBody } from "./TextBody";

/** A frame cannot be measured from outside, so the tall view is a multiple of the guess. */
const TALL = { times: 4, least: 900 };

type Props = {
  mail: Mail;
  /** Told which pictures of the mail show in the body, so the others are listed. */
  onShown: (shown: ReadonlySet<string>) => void;
};

/** The body of one mail, as HTML in a sealed frame or as plain text. A new mail starts over. */
export function BodyView({ mail, onShown }: Props) {
  const [view, setView] = useState<"html" | "text">(mail.html ? "html" : "text");
  const [hasWeb, setWeb] = useState(false);
  const [isTall, setTall] = useState(false);
  const [cleaned, setCleaned] = useState<{ result: Cleaned; hasWeb: boolean; isLeftOut: boolean } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!mail.html) return;
    let isGone = false;
    const pictures = inliner(picturesOf(mail.parts));
    cleanHtml(mail.html, pictures.address, hasWeb).then(
      (found) => {
        if (isGone) return;
        // One that some place had to do without stays in the list.
        const result = { ...found, shown: new Set([...found.shown].filter((id) => !pictures.left.has(id))) };
        setCleaned({ result, hasWeb, isLeftOut: pictures.left.size > 0 });
        onShown(result.shown);
      },
      // With no body drawn, every picture is listed.
      () => { if (!isGone) { setError(LOAD_FAILED); onShown(new Set()); } },
    );
    return () => { isGone = true; };
  }, [mail, hasWeb]);

  const shown = view === "html" ? cleaned?.result ?? null : null;
  const hasBoth = Boolean(mail.html && mail.text);
  const web = cleaned?.result.web ?? 0;

  function print() {
    const attachments = splitParts(mail.parts, cleaned?.result.shown ?? new Set()).map(({ name }) => name);
    if (view === "html") {
      if (cleaned) printMail({ mail, attachments, hasWeb: cleaned.hasWeb, html: cleaned.result });
    } else printMail({ mail, attachments, hasWeb: false, html: null, text: mail.text ?? "" });
  }

  return (
    <div className="mail-body">
      <div className="mail-bar">
        {hasBoth && <Choice legend="Show" value={view} onChange={setView} options={[{ value: "html", label: "As designed" }, { value: "text", label: "Plain text" }]} />}
        {view === "html" && <button type="button" className="btn btn-quiet" aria-pressed={isTall} onClick={() => setTall(!isTall)}>{isTall ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}{isTall ? "Shorter view" : "Taller view"}</button>}
        <button type="button" className="btn" onClick={print} disabled={view === "html" && !cleaned}><Printer size={18} aria-hidden="true" />Print or save as PDF</button>
      </div>
      {view === "html" && web > 0 && (
        <div className="mail-web" role="status">
          <ImageIcon size={22} aria-hidden="true" />
          {hasWeb
            ? <p>{web === 1 ? "The picture was" : "The pictures were"} loaded from the web. The sender can now see that this email was opened.</p>
            : <>
              <p>{web === 1 ? "1 picture on the web was" : `${web} pictures on the web were`} not loaded, so the sender does not learn that you opened this. Loading {web === 1 ? "it" : "them"} tells the sender when, and from which internet address.</p>
              <button type="button" className="btn btn-quiet" onClick={() => setWeb(true)}>{web === 1 ? "Load it" : "Load them"}</button>
            </>}
        </div>
      )}
      {shown && cleaned!.isLeftOut && <p role="status" className="mail-web">The pictures of this email are too large to all be shown in its body. Those left out are in the attachments.</p>}
      {error && <p role="alert" className="mail-problem">{error}</p>}
      {shown && (
        <iframe
          // A new frame each time, so going back in the browser never steps through old bodies.
          key={String(cleaned!.hasWeb)}
          className="mail-frame"
          title="Message body"
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          srcDoc={frameDocument(shown, { hasWeb: cleaned!.hasWeb })}
          style={{ height: isTall ? Math.max(TALL.least, shown.height * TALL.times) : shown.height }}
        />
      )}
      {view === "text" && <TextBody text={mail.text ?? ""} />}
      {shown && shown.links.length > 0 && (
        <details className="mail-fold">
          <summary><Link2 size={18} aria-hidden="true" />Where the {shown.links.length === 1 ? "link goes" : `${shown.links.length} links go`}</summary>
          <ul className="mail-links">
            {shown.links.map(({ text, address }, i) => <li key={i}><span>{text || "Picture or button"}</span><code>{address}</code></li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
