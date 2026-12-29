/** What goes inside the code, written the way phones expect each kind. */
export type Kind = "link" | "wifi" | "contact" | "text";
export type Wifi = { name: string; password: string; security: "WPA" | "WEP" | "nopass"; isHidden: boolean };
export type Contact = { name: string; phone: string; email: string; company: string; website: string };
export type Fields = { link: string; wifi: Wifi; contact: Contact; text: string };

export const EMPTY: Fields = {
  link: "",
  wifi: { name: "", password: "", security: "WPA", isHidden: false },
  contact: { name: "", phone: "", email: "", company: "", website: "" },
  text: "",
};

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const WITH_PORT = /^[^\s/:]+\.[^\s/:]+:\d+([/?#]|$)/;
const EMAIL = /^[^\s@/:?#=]+@[^\s@/:?#]+\.[^\s@/:?#]+$/;
const DOMAIN = /^[^\s/?#]+\.[^\s/?#]{2,}([/?#]|$)/;

/** A phone opens "example.com" as a search and "https://example.com" as a page. */
export function linkOf(typed: string): string {
  const link = typed.trim();
  if (EMAIL.test(link)) return `mailto:${link}`;
  return WITH_PORT.test(link) || (!SCHEME.test(link) && DOMAIN.test(link)) ? `https://${link}` : link;
}

const inWifi = (text: string) => text.replace(/[\\;,:"]/g, "\\$&");
const inCard = (text: string) => text.trim().replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

function wifi({ name, password, security, isHidden }: Wifi): string {
  // A phone cannot join a locked network from a code without its password.
  if (!name || (security !== "nopass" && !password)) return "";
  return `WIFI:T:${security};S:${inWifi(name)};${security === "nopass" ? "" : `P:${inWifi(password)};`}${isHidden ? "H:true;" : ""};`;
}

function contact({ name, phone, email, company, website }: Contact): string {
  if (![name, phone, email, company, website].some((field) => field.trim())) return "";
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.pop() ?? "";
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${inCard(last)};${inCard([first, ...rest].join(" "))};;;`,
    // The one field a card cannot be without.
    `FN:${inCard(name || company || email || phone || website)}`,
    company && `ORG:${inCard(company)}`,
    phone && `TEL;TYPE=CELL:${phone.trim()}`,
    email && `EMAIL:${email.trim()}`,
    website && `URL:${linkOf(website)}`,
    "END:VCARD",
  ];
  return lines.filter(Boolean).join("\r\n");
}

/** Empty when there is nothing to put in the code yet. */
export function payloadOf(kind: Kind, fields: Fields): string {
  if (kind === "wifi") return wifi(fields.wifi);
  if (kind === "contact") return contact(fields.contact);
  return kind === "link" ? linkOf(fields.link) : fields.text.trim();
}
