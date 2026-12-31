/** .msg, one message as Outlook saves it to a folder (MS-OXMSG). */
import type { FieldsData } from "@kenjiuno/msgreader";
import { openSealed } from "./cms";
import { decodeText, labelOfCodepage } from "./codepage";
import { ENCRYPTED, readEml } from "./eml";
import { headerLines, headerValue } from "./format";
import { emptyMail, MailProblem, type Mail, type Part } from "./model";
import { safeName, typeOfName } from "./names";
import { detailsOf, isItem } from "./msg-item";
import { recipientsOf, senderOf } from "./msg-people";
import { rtfFromCompressed } from "./rtf";

type Reader = import("@kenjiuno/msgreader").default;

const NOT_A_MESSAGE = "This file is not an Outlook message, or it is damaged. A .msg comes from dragging an email out of Outlook.";

async function open(bytes: Uint8Array): Promise<{ reader: Reader; data: FieldsData }> {
  const imported = (await import("@kenjiuno/msgreader")).default as unknown as { default?: unknown };
  // Built for Node, the class sits one level deeper than the types say.
  const MsgReader = (imported.default ?? imported) as typeof import("@kenjiuno/msgreader").default;
  const buffer = bytes.slice().buffer;
  const read = (ansiEncoding: string) => {
    const reader = new MsgReader(buffer);
    reader.parserConfig = { ansiEncoding };
    return { reader, data: reader.getFileData() };
  };
  try {
    const first = read("windows-1252");
    // Old 8-bit text is in the alphabet the message itself names, known only once read.
    const label = labelOfCodepage(first.data.messageCodepage ?? first.data.internetCodepage);
    return label === "windows-1252" ? first : read(label);
  } catch {
    throw new MailProblem(NOT_A_MESSAGE);
  }
}

function bodyOf(data: FieldsData): Pick<Mail, "html" | "text"> {
  const rtf = rtfFromCompressed(data.compressedRtf);
  const page = labelOfCodepage(data.internetCodepage ?? data.messageCodepage);
  const html = data.html ? decodeText(data.html, page).replace(/\0+$/, "") : data.bodyHtml;
  return { html: html || rtf?.html || null, text: data.body || rtf?.text || null };
}

function partOf(reader: Reader, attachment: FieldsData, i: number): Part | null {
  const read = () => reader.getAttachment(attachment).content;
  if (attachment.innerMsgContent) {
    const name = safeName(`${attachment.innerMsgContentFields?.subject || attachment.name || "Attached message"}.msg`, "Attached message.msg");
    return { name, type: "application/vnd.ms-outlook", size: null, read };
  }
  // A link to a file kept elsewhere, or an object only Outlook draws, has no bytes.
  if (attachment.dataId === undefined) return null;
  const name = safeName(attachment.fileName || attachment.name || attachment.fileNameShort, `attachment-${i + 1}.bin`);
  return { name, type: attachment.attachMimeTag || typeOfName(name), size: attachment.contentLength ?? null, read, contentId: attachment.pidContentId || undefined };
}

/** A signed or encrypted mail that Outlook kept whole, as one attachment. */
async function unsealed(mail: Mail): Promise<Mail> {
  const sealed = mail.parts.find(({ name, type }) => /\.p7m$/i.test(name) || /pkcs7-mime|multipart\/signed/i.test(type));
  if (!sealed) return mail;
  const bytes = sealed.read();
  const inside = openSealed(bytes);
  if (inside?.isLocked) throw new MailProblem(ENCRYPTED);
  const signed = await readEml(inside ? inside.content : bytes);
  const others = mail.parts.filter((part) => part !== sealed);
  return { ...mail, html: signed.html ?? mail.html, text: signed.text ?? mail.text, parts: [...signed.parts, ...others] };
}

export async function readMsg(bytes: Uint8Array): Promise<Mail> {
  const { reader, data } = await open(bytes);
  const attachments = data.attachments ?? [];
  if (data.dataType !== "msg" || !(data.messageClass || data.subject || data.body || data.compressedRtf || data.recipients?.length || attachments.length)) {
    throw new MailProblem(NOT_A_MESSAGE);
  }
  const headers = headerLines(data.headers);
  const sent = Date.parse(data.clientSubmitTime ?? data.messageDeliveryTime ?? "");
  const messageClass = data.messageClass ?? "IPM.Note";
  const mail: Mail = {
    ...emptyMail(),
    kind: isItem(messageClass) ? "item" : "mail",
    subject: data.subject ?? "",
    from: senderOf(data, headers),
    ...recipientsOf(data.recipients ?? []),
    date: Number.isNaN(sent) ? null : { at: sent, written: headerValue(headers, "Date") },
    headers,
    details: detailsOf(messageClass, data),
    ...bodyOf(data),
    parts: attachments.flatMap((attachment, i) => partOf(reader, attachment, i) ?? []),
  };
  return /\.SMIME/i.test(messageClass) ? unsealed(mail) : mail;
}
