/** What a photo was carrying, in the few lines that matter to whoever is about to send it. */
export type Notes = {
  place: string | null;
  camera: string | null;
  taken: string | null;
  /** Names of people, serial numbers and programs. */
  others: string[];
  /** How many fields there were in all. */
  count: number;
};

/** What exifr hands back: field names as the format calls them. */
export type RawNotes = Record<string, unknown>;

const PERSONAL = ["Artist", "OwnerName", "CameraOwnerName", "Copyright", "creator", "Byline", "SerialNumber", "BodySerialNumber", "LensSerialNumber", "Software", "CreatorTool", "UserComment", "ImageDescription", "Caption"];
/** Left on purpose, so it is not a note: how to turn the photo. */
const KEPT = new Set(["Orientation"]);
/** Worked out by exifr from fields that are counted already. */
const REPEATED = new Set(["latitude", "longitude"]);
const MAX_LENGTH = 60;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (value: number) => String(value).padStart(2, "0");

/** The camera writes its own clock, with no time zone, and exifr reads that as local time. */
export function formatTaken(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** About ten meters, which is as well as a phone knows. */
const degrees = (value: number, [positive, negative]: string) => `${Math.abs(value).toFixed(4)}° ${value >= 0 ? positive : negative}`;

const isDate = (value: unknown): value is Date => value instanceof Date && !Number.isNaN(value.getTime());

function asText(value: unknown): string {
  const text = typeof value === "string" || typeof value === "number" ? String(value).replaceAll("\0", "").trim() : "";
  return text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH)}…` : text;
}

function cameraIn({ Make, Model }: RawNotes): string | null {
  const [make, model] = [asText(Make), asText(Model)];
  // "Canon Canon EOS R6" is what the two fields say together.
  return (model.toLowerCase().startsWith(make.toLowerCase()) ? model : `${make} ${model}`).trim() || null;
}

export function notesIn(raw: RawNotes | undefined): Notes {
  const fields = raw ?? {};
  const names = Object.keys(fields).filter((name) => !KEPT.has(name) && !REPEATED.has(name) && fields[name] !== undefined);
  const { latitude, longitude } = fields;
  const taken = [fields.DateTimeOriginal, fields.CreateDate, fields.ModifyDate].find(isDate);
  const hasPlace = typeof latitude === "number" && typeof longitude === "number" && Number.isFinite(latitude) && Number.isFinite(longitude);
  return {
    place: hasPlace ? `${degrees(latitude, "NS")}, ${degrees(longitude, "EW")}` : null,
    camera: cameraIn(fields),
    taken: taken ? formatTaken(taken) : null,
    others: [...new Set(PERSONAL.map((name) => asText(fields[name])).filter(Boolean))],
    count: names.length,
  };
}
