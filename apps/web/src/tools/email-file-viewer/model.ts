/** What every kind of email file is turned into, so the page reads one shape. */
export type Person = { name: string; address: string };

export type Part = {
  name: string;
  type: string;
  /** Unknown for a message kept inside another .msg, which is only written out when asked. */
  size: number | null;
  read: () => Uint8Array;
  /** Set when the body can name this part, as in cid:logo. */
  contentId?: string;
};

export type SentOn = {
  at: number;
  /** As the sender's computer wrote it, with its own time zone. Empty when the file has none. */
  written: string;
};

export type Mail = {
  /** A mail, the file Outlook sends in place of attachments, or a calendar or contact item. */
  kind: "mail" | "tnef" | "item";
  subject: string;
  from: Person[];
  to: Person[];
  cc: Person[];
  bcc: Person[];
  date: SentOn | null;
  html: string | null;
  text: string | null;
  /** The header lines, one each, as they came. */
  headers: string[];
  parts: Part[];
  /** What a calendar or contact item holds, as label and value. */
  details: [string, string][];
  /** Something in the file could not be read: it was cut short, or says something this page does not know. */
  isCut?: boolean;
};

export const emptyMail = (): Mail => ({ kind: "mail", subject: "", from: [], to: [], cc: [], bcc: [], date: null, html: null, text: null, headers: [], parts: [], details: [] });

/** A file that will not open, with what to tell the visitor. */
export class MailProblem extends Error {}
