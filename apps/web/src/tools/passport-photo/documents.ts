/**
 * What each government asks of the photo, checked against its own pages on 2026-12-31.
 * Nothing here is rounded to look tidier, and a country whose page nobody could
 * read is left out: "Other size" serves it.
 */
export type PhotoDocument = {
  id: string;
  country: string;
  name: string;
  /** Millimetres for a print, pixels for a file they take online. */
  unit: "mm" | "px";
  width: number;
  height: number;
  /** The size as the office writes it. */
  size: string;
  /** From chin to the top of the head, in the same unit. Absent where no figure is given. */
  head?: [min: number, max: number];
  /** Where no figure is given: how much of the height our crop gives the head. */
  looseHead?: number;
  /** What "top" means where the office says it. */
  top?: "skull" | "hair";
  /** For prints. 300 where the office asks no more. */
  dpi?: number;
  /** For files: the largest worth writing, and the sizes in KB they take. */
  largest?: [width: number, height: number];
  kilobytes?: [min: number, max: number];
  background: string;
  rules: string[];
  /** Why a photo made here will be turned away. Nothing is handed back then. */
  refused?: string;
  /** Where the print has to come from, when not any printer will do. */
  printNote?: string;
  sources: string[];
};

const US_PAGE = "https://travel.state.gov/en/passports/apply/help/photos.html";
const NL_PAGE = "https://www.government.nl/topics/identification-documents/requirements-for-photos";
const NL = {
  country: "Netherlands",
  unit: "mm",
  width: 35,
  height: 45,
  size: "35 × 45 mm",
  dpi: 400,
  background: "Plain light grey, light blue or white.",
  rules: ["Taken in the last 6 months.", "Not altered by computer software.", "Glasses only if they are fully transparent.", "Print on smooth photo paper of good quality."],
  sources: [NL_PAGE],
} as const;

const DE = {
  country: "Germany",
  unit: "mm",
  width: 35,
  height: 45,
  size: "35 × 45 mm",
  dpi: 600,
  top: "skull",
  background: "One colour, bright.",
  rules: ["Face in the middle.", "Printed at 600 dpi or more, on good paper.", "Not for a German passport or ID card applied for in Germany: since 1 May 2025 those take only digital photos from an authorised studio or booth."],
  sources: ["https://www.germany.info/resource/blob/929404/6e3eee9fd4d86e16aaefe0e92d809332/visa-photo-examples-data.pdf", "https://www.wiesbaden.de/en/vv/produkte/34/Information-Lichtbilder"],
} as const;

export const DOCUMENTS: PhotoDocument[] = [
  {
    id: "us", country: "United States", name: "Passport or visa", unit: "mm", width: 50.8, height: 50.8, size: "2 × 2 in (51 × 51 mm)", head: [25.4, 34.925],
    background: "Plain white or off-white, with no shadows, texture or lines.",
    rules: ["Taken in the last 6 months.", "No glasses, unless you have a documented medical reason.", "No filters, editing apps or AI on the photo.", "Print on matte or glossy photo paper."],
    sources: [US_PAGE],
  },
  {
    id: "au", country: "Australia", name: "Passport", unit: "mm", width: 35, height: 45, size: "35 × 45 mm", head: [32, 36],
    background: "Plain and light.",
    rules: ["Less than 6 months old.", "No glasses, unless you need them for a medical reason.", "Printed by dye sublimation on heavy glossy paper of at least 200 gsm. Inkjet prints are not accepted."],
    printNote: "Take the JPG to a photo shop that prints by dye sublimation. An inkjet print, at home or elsewhere, is not accepted.",
    sources: ["https://www.passports.gov.au/PhotoGuidelines"],
  },
  { ...DE, id: "de", name: "Visa, at a German mission abroad", head: [32, 36], rules: [...DE.rules], sources: [...DE.sources] },
  { ...DE, id: "de-child", name: "Visa, child aged 9 or younger", head: [22, 36], rules: [...DE.rules], sources: [...DE.sources] },
  {
    id: "in", country: "India", name: "Passport, online photo", unit: "px", width: 630, height: 810, size: "630 × 810 pixels, up to 250 KB", head: [648, 688.5], top: "hair",
    kilobytes: [0, 250],
    background: "White.",
    rules: ["At most 250 KB.", "No glasses.", "Not altered by computer software."],
    sources: [
      "https://mportal.passportindia.gov.in/pdf/Guidelines_for_ICAO_Compliant_Photographs_for_Passport_Applications.pdf",
      "https://www.indembassybern.gov.in/page/notice-reg-icao-photo-requirements/",
    ],
  },
  { ...NL, id: "nl", name: "Passport or ID card, age 11 and over", head: [26, 30], rules: [...NL.rules], sources: [...NL.sources] },
  { ...NL, id: "nl-child", name: "Passport or ID card, under 11", head: [19, 30], rules: [...NL.rules], sources: [...NL.sources] },
  {
    id: "nz", country: "New Zealand", name: "Passport, online photo", unit: "px", width: 900, height: 1200, size: "3:4, at least 900 × 1200 pixels", looseHead: 0.5,
    largest: [2400, 3200], kilobytes: [250, 5000],
    background: "Plain and light.",
    rules: ["Leave your shoulders in, and space around your head and hair.", "No selfies.", "Less than 6 months old.", "No filters or digital changes."],
    sources: ["https://www.passports.govt.nz/passport-photos/passport-photo-requirements/"],
  },
  {
    id: "ca", country: "Canada", name: "Passport", unit: "mm", width: 50, height: 70, size: "50 × 70 mm", head: [31, 36],
    background: "Plain white or light.",
    rules: [],
    refused: "Canada does not accept a photo made here. It must be taken in person by a commercial photographer or photo studio, and cropping around the head and shoulders, editing software, filters and AI tools all count as altering it.",
    sources: ["https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html"],
  },
  {
    id: "fr", country: "France", name: "Passport or ID card", unit: "mm", width: 35, height: 45, size: "35 × 45 mm", head: [32, 36], top: "skull",
    background: "Plain light blue or light grey. White is not allowed.",
    rules: [],
    refused: "France takes only photos made by an authorised photographer or in an approved booth. A photo made here would be turned down.",
    sources: ["https://www.service-public.gouv.fr/particuliers/vosdroits/F10619"],
  },
  {
    id: "uk", country: "United Kingdom", name: "Passport", unit: "mm", width: 35, height: 45, size: "35 × 45 mm", head: [29, 34], top: "skull",
    background: "Plain cream or light grey.",
    rules: [],
    refused: "The UK says a printed photo must not be cut down from a larger picture, and a photo made here is. Get the print from a booth or a shop. Applying online, send your photo uncropped: they crop it themselves.",
    sources: ["https://www.gov.uk/photos-for-passports/photo-requirements", "https://www.gov.uk/photos-for-passports"],
  },
];

export const DEFAULT_DOCUMENT = "us";
export const OTHER = "other";
/** The head of a size we know nothing about, as a share of the height, and how far it can be changed. */
export const OTHER_HEAD = 0.7;
export const HEAD_SHARES = { least: 0.3, most: 0.85 };

export type OtherSize = { width: number; height: number; unit: "mm" | "in" };

/** The sides a photo can have, in millimetres, and what to say in each unit when one is outside them. */
const [SHORTEST_SIDE, LONGEST_SIDE] = [15, 200];
export const sizeHint = (unit: OtherSize["unit"]) =>
  `Type a width and a height between ${unit === "mm" ? `${SHORTEST_SIDE} and ${LONGEST_SIDE} mm` : "0.6 and 7.8 inches"}.`;

/** A size the visitor typed. Null when it is not one a photo can have. */
export function otherDocument({ width, height, unit }: OtherSize): PhotoDocument | null {
  const [wide, high] = [width, height].map((side) => (unit === "in" ? side * 25.4 : side));
  if (![wide, high].every((side) => side >= SHORTEST_SIDE && side <= LONGEST_SIDE)) return null;
  return { id: OTHER, country: "Other", name: "Other size", unit: "mm", width: wide, height: high, size: `${width} × ${height} ${unit}`, looseHead: OTHER_HEAD, background: "", rules: [], sources: [] };
}

/** How much of the photo's height the head takes: the middle of what is asked, or our own crop. */
export const headShare = ({ head, height, looseHead = OTHER_HEAD }: PhotoDocument) => (head ? (head[0] + head[1]) / 2 / height : looseHead);
