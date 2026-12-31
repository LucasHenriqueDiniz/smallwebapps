/** Windows names the alphabet of old text by number; the browser names it by word. */
const LABELS: Record<number, string> = {
  437: "windows-1252", 850: "windows-1252", 874: "windows-874", 932: "shift_jis", 936: "gbk", 949: "euc-kr", 950: "big5",
  1200: "utf-16le", 1201: "utf-16be", 20127: "windows-1252", 20866: "koi8-r", 21866: "koi8-u", 28591: "windows-1252",
  28592: "iso-8859-2", 28595: "iso-8859-5", 28597: "iso-8859-7", 28598: "iso-8859-8", 28599: "windows-1254", 28605: "iso-8859-15",
  50220: "iso-2022-jp", 50221: "iso-2022-jp", 50222: "iso-2022-jp", 51932: "euc-jp", 51949: "euc-kr", 54936: "gb18030", 65001: "utf-8",
};

export const labelOfCodepage = (codepage: number | undefined): string =>
  (codepage && (codepage >= 1250 && codepage <= 1258 ? `windows-${codepage}` : LABELS[codepage])) || "windows-1252";

/** The Windows alphabet of a language, by the low ten bits of its number. The rest write in 1252. */
const ALPHABETS: Record<number, number> = {
  0x01: 1256, 0x02: 1251, 0x05: 1250, 0x08: 1253, 0x0d: 1255, 0x0e: 1250, 0x11: 932, 0x12: 949, 0x15: 1250, 0x18: 1250, 0x19: 1251,
  0x1a: 1250, 0x1b: 1250, 0x1c: 1250, 0x1e: 874, 0x1f: 1254, 0x20: 1256, 0x22: 1251, 0x23: 1251, 0x24: 1250, 0x25: 1257, 0x26: 1257,
  0x27: 1257, 0x29: 1256, 0x2a: 1258, 0x2f: 1251,
};
const CHINESE = 0x04;
/** Taiwan, Hong Kong and Macao, which write the long characters. */
const TRADITIONAL = new Set([0x0404, 0x0c04, 0x1404]);
/** Mail in Japanese goes out in an alphabet of its own, which Windows never keeps its strings in. */
const SENT_AS = new Set([50220, 50221, 50222, 51932]);

type Said = { messageCodepage?: number; messageLocaleId?: number; internetCodepage?: number };

/** The alphabet of the 8-bit strings of an old message. The internet codepage is about the body it sends, so it is asked last. */
export function ansiLabelOf({ messageCodepage, messageLocaleId = 0, internetCodepage }: Said): string {
  const language = messageLocaleId & 0x3ff;
  const ofLanguage = language === CHINESE ? (TRADITIONAL.has(messageLocaleId) ? 950 : 936) : ALPHABETS[language];
  return labelOfCodepage(messageCodepage ?? ofLanguage ?? (SENT_AS.has(internetCodepage ?? 0) ? 932 : internetCodepage));
}

export function decodeText(bytes: Uint8Array, label: string): string {
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
