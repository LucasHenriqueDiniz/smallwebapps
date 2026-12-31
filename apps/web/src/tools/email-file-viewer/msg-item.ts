/** A .msg is not always a mail: calendar entries and contacts are saved the same way. */
import type { FieldsData } from "@kenjiuno/msgreader";
import { longDate } from "./format";

const ITEMS = /^IPM\.(Appointment|Schedule|Contact|DistList|Task|StickyNote|Activity)/i;

export const isItem = (messageClass: string) => ITEMS.test(messageClass);

const when = (value: string | undefined) => (value && !Number.isNaN(Date.parse(value)) ? longDate(Date.parse(value)) : undefined);

export function detailsOf(messageClass: string, data: FieldsData): [string, string][] {
  if (!isItem(messageClass)) return [];
  const rows: [string, string | undefined][] = /^IPM\.(Contact|DistList)/i.test(messageClass)
    ? [
      ["Company", data.companyName], ["Job title", data.title], ["Email", data.email1EmailAddress],
      ["Work phone", data.businessTelephoneNumber], ["Mobile", data.mobileTelephoneNumber], ["Home phone", data.homeTelephoneNumber],
    ]
    : [["Starts", when(data.apptStartWhole)], ["Ends", when(data.apptEndWhole)], ["Where", data.apptLocation || data.location]];
  return rows.filter((row): row is [string, string] => Boolean(row[1]));
}
