/** .eml, the form mail travels in. */
import type { Address, Attachment, Email } from "postal-mime";
import { openSealed } from "./cms";
import { emptyMail, MailProblem, type Mail, type Part, type Person } from "./model";
import { nameFor, safeName } from "./names";

export const ENCRYPTED = "This email is encrypted. Only your own mail program, with your certificate or key, can open it.";

const people = (list: Address[] = []): Person[] =>
  list.flatMap((entry) => (entry.group ? entry.group : [entry])).map(({ name, address }) => ({ name: name ?? "", address: address ?? "" }));

const bytesOf = ({ content }: Attachment): Uint8Array =>
  typeof content === "string" ? new TextEncoder().encode(content) : content instanceof Uint8Array ? content : new Uint8Array(content);

function partOf(attachment: Attachment, i: number): Part {
  const bytes = bytesOf(attachment);
  const fallback = attachment.mimeType === "message/rfc822" ? "Attached message.eml" : nameFor(attachment.mimeType, i + 1);
  return { name: safeName(attachment.filename, fallback), type: attachment.mimeType, size: bytes.length, read: () => bytes, contentId: attachment.contentId };
}

const SEALED_TYPE = /^application\/(x-)?pkcs7-mime$/;
const isLockedType = (email: Email) =>
  email.headers.some(({ key, value }) => key === "content-type" && /multipart\/encrypted/i.test(value));

/** A signed mail can travel sealed in one piece; what is inside is a mail again. */
function sealedPart(email: Email): Attachment | undefined {
  return email.attachments.find(({ mimeType, filename }) => SEALED_TYPE.test(mimeType) || /\.p7m$/i.test(filename ?? ""));
}

async function parse(bytes: Uint8Array) {
  const { default: PostalMime } = await import("postal-mime");
  const parser = new PostalMime({ forceRfc822Attachments: true });
  const email = await parser.parse(bytes);
  // postal-mime writes a missing text or HTML body out of the other one. This says which was really sent.
  const sent = [...(parser as unknown as { textMap: Map<unknown, { html?: unknown; plain?: unknown }> }).textMap.values()];
  return { email, hasHtml: sent.some(({ html }) => html), hasText: sent.some(({ plain }) => plain) };
}

export async function readEml(bytes: Uint8Array, depth = 0): Promise<Mail> {
  const { email, hasHtml, hasText } = await parse(bytes).catch((reason: unknown) => {
    if (reason instanceof Error && /^EMAX/.test((reason as Error & { code?: string }).code ?? "")) {
      throw new MailProblem("This email is built in more layers than a mail program would make. It was not opened.");
    }
    throw reason;
  });
  if (isLockedType(email)) throw new MailProblem(ENCRYPTED);
  const sealed = sealedPart(email);
  const inside = sealed && openSealed(bytesOf(sealed));
  if (inside?.isLocked) throw new MailProblem(ENCRYPTED);
  const attachments = inside ? email.attachments.filter((each) => each !== sealed) : email.attachments;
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
  };
  if (inside && depth < 4) {
    const signed = await readEml(inside.content, depth + 1);
    return { ...mail, html: signed.html, text: signed.text, parts: [...signed.parts, ...mail.parts] };
  }
  return mail;
}

function dateOf({ date, headers }: Email): Mail["date"] {
  const at = date ? Date.parse(date) : Number.NaN;
  return Number.isNaN(at) ? null : { at, written: headers.find(({ key }) => key === "date")?.value ?? "" };
}
