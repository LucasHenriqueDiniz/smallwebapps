/** One file, whatever kind, to a message or a reason why not. */
import { readEml } from "./eml";
import { MailProblem, type Mail } from "./model";
import { formatOf } from "./sniff";

const OTHER: Record<string, string> = {
  pst: "This is a whole Outlook data file (.pst or .ost), not one email. Open it in Outlook, then drag the message you want out of it as a .msg.",
  mbox: "This is a mailbox (.mbox) with many emails in one file. Open it in a mail program such as Thunderbird and save the one you want as .eml.",
  other: "This is not an email file. This page opens .eml, .msg and winmail.dat.",
};

export async function openMail(bytes: Uint8Array, name: string): Promise<Mail> {
  if (bytes.length === 0) throw new MailProblem("This file is empty.");
  const format = formatOf(bytes, name);
  if (format === "eml") return readEml(bytes);
  if (format === "msg") return (await import("./msg")).readMsg(bytes);
  if (format === "tnef") return (await import("./tnef")).readTnef(bytes);
  if (/\.(pst|ost)$/i.test(name)) throw new MailProblem(OTHER.pst);
  throw new MailProblem(OTHER[format]);
}
