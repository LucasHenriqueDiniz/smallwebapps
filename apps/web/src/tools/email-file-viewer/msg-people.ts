/** Who a .msg is from and to. Exchange addresses are a directory path, shown only when nothing better is there. */
import type { FieldsData } from "@kenjiuno/msgreader";
import { headerValue } from "./format";
import type { Mail, Person } from "./model";

const isExchange = (address: string) => /^\/o=/i.test(address);

function personOf(name: string | undefined, ...addresses: (string | undefined)[]): Person {
  const smtp = addresses.find((address) => address && !isExchange(address));
  const path = addresses.find((address) => address && isExchange(address));
  if (smtp) return { name: name && name !== smtp ? name : "", address: smtp };
  if (name) return { name, address: "" };
  return { name: path?.split(/\/cn=/i).pop() ?? "", address: "" };
}

export function senderOf(data: FieldsData, headers: readonly string[]): Person[] {
  const fromHeader = /<([^<>@\s]+@[^<>@\s]+)>/.exec(headerValue(headers, "From"))?.[1];
  const person = personOf(data.senderName, data.senderSmtpAddress, data.sentRepresentingSmtpAddress, data.senderEmail?.includes("@") ? data.senderEmail : undefined, fromHeader, data.senderEmail);
  return person.name || person.address ? [person] : [];
}

export function recipientsOf(recipients: FieldsData[]): Pick<Mail, "to" | "cc" | "bcc"> {
  const of = (kind: "to" | "cc" | "bcc") => recipients
    .filter(({ recipType }) => (recipType ?? "to") === kind)
    .map((each) => personOf(each.name, each.smtpAddress, each.email));
  return { to: of("to"), cc: of("cc"), bcc: of("bcc") };
}
