/** .eml, the form mail travels in. */
import type { Address, Attachment, Email } from "postal-mime";
import { emptyMail, MailProblem, type Mail, type Part, type Person } from "./model";
import { nameFor, safeName } from "./names";
import { ENCRYPTED, messageInside, SEALED_TYPE } from "./sealed";

/** Signed mail sealed inside signed mail, further than this stays an attachment. */
const MOST_ENVELOPES = 4;

const people = (list: Address[] = []): Person[] =>
  list.flatMap((entry) => (entry.group ? entry.group : [entry])).map(({ name, address }) => ({ name: name ?? "", address: address ?? "" }));

const bytesOf = ({ content }: Attachment): Uint8Array =>
  typeof content === "string" ? new TextEncoder().encode(content) : content instanceof Uint8Array ? content : new Uint8Array(content);

function partOf(attachment: Attachment, i: number): Part {
  const bytes = bytesOf(attachment);
  const fallback = attachment.mimeType === "message/rfc822" ? "Attached message.eml" : nameFor(attachment.mimeType, i + 1);
  return { name: safeName(attachment.filename, fallback), type: attachment.mimeType, size: bytes.length, read: () => bytes, contentId: attachment.contentId };
}

const contentTypeOf = (email: Email) => email.headers.find(({ key }) => key === "content-type")?.value ?? "";

/** A mail without the end its own parts promise was cut on the way. */
const isCutShort = (bytes: Uint8Array, boundary: string) => boundary !== "" && !new TextDecoder("latin1").decode(bytes).includes(`--${boundary}--`);

/**
 * What postal-mime keeps of the parsing and does not put in its answer. The boundary
 * is the one it split the mail by, so quotes, comments and other parameters are read
 * once, by it. Empty for a mail that is not in parts.
 */
type Kept = {
  textMap: Map<unknown, { html?: unknown; plain?: unknown }>;
  root: { contentType: { multipart: string | false; parsed: { params: { boundary?: string } } } };
};

async function parse(bytes: Uint8Array) {
  const { default: PostalMime } = await import("postal-mime");
  const parser = new PostalMime({ forceRfc822Attachments: true });
  const email = await parser.parse(bytes);
  const { textMap, root } = parser as unknown as Kept;
  // postal-mime writes a missing text or HTML body out of the other one. This says which was really sent.
  const sent = [...textMap.values()];
  const boundary = root.contentType.multipart ? (root.contentType.parsed.params.boundary ?? "").trimEnd() : "";
  return { email, boundary, hasHtml: sent.some(({ html }) => html), hasText: sent.some(({ plain }) => plain) };
}

export async function readEml(bytes: Uint8Array, depth = 0): Promise<Mail> {
  const { email, boundary, hasHtml, hasText } = await parse(bytes).catch((reason: unknown) => {
    if (reason instanceof Error && /^EMAX/.test((reason as Error & { code?: string }).code ?? "")) {
      throw new MailProblem("This email is built in more layers than a mail program would make. It was not opened.");
    }
    throw reason;
  });
  const contentType = contentTypeOf(email);
  if (/^multipart\/encrypted/i.test(contentType)) throw new MailProblem(ENCRYPTED);
  // Only when the whole mail is the envelope is it opened as the mail.
  const [envelope] = SEALED_TYPE.test(contentType.split(";")[0].trim()) ? email.attachments : [];
  const inside = envelope && messageInside(bytesOf(envelope));
  const isOpened = Boolean(inside) && depth < MOST_ENVELOPES;
  const attachments = isOpened ? email.attachments.filter((each) => each !== envelope) : email.attachments;
  const mail: Mail = {
    ...emptyMail(),
    subject: email.subject ?? "",
    from: people(email.from ? [email.from] : []),
    to: people(email.to),
    cc: people(email.cc),
    bcc: people(email.bcc),
    date: dateOf(email),
    html: hasHtml ? email.html ?? null : null,
    text: hasText ? email.text ?? null : null,
    headers: email.headerLines.map(({ line }) => line),
    parts: attachments.map(partOf),
    isCut: isCutShort(bytes, boundary),
  };
  if (inside && isOpened) {
    const signed = await readEml(inside, depth + 1);
    return { ...mail, html: signed.html, text: signed.text, parts: [...signed.parts, ...mail.parts] };
  }
  return mail;
}

function dateOf({ date, headers }: Email): Mail["date"] {
  const at = date ? Date.parse(date) : Number.NaN;
  return Number.isNaN(at) ? null : { at, written: headers.find(({ key }) => key === "date")?.value ?? "" };
}
