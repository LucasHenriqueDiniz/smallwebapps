/** Windows names the alphabet of old text by number; the browser names it by word. */
const LABELS: Record<number, string> = {
  437: "windows-1252", 850: "windows-1252", 874: "windows-874", 932: "shift_jis", 936: "gbk", 949: "euc-kr", 950: "big5",
  1200: "utf-16le", 1201: "utf-16be", 20127: "windows-1252", 20866: "koi8-r", 21866: "koi8-u", 28591: "windows-1252",
  28592: "iso-8859-2", 28595: "iso-8859-5", 28597: "iso-8859-7", 28598: "iso-8859-8", 28599: "windows-1254", 28605: "iso-8859-15",
  50220: "iso-2022-jp", 50221: "iso-2022-jp", 50222: "iso-2022-jp", 51932: "euc-jp", 51949: "euc-kr", 54936: "gb18030", 65001: "utf-8",
};

export const labelOfCodepage = (codepage: number | undefined): string =>
  (codepage && (codepage >= 1250 && codepage <= 1258 ? `windows-${codepage}` : LABELS[codepage])) || "windows-1252";

export function decodeText(bytes: Uint8Array, label: string): string {
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
