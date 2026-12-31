/** From the dropped files to one list of contacts, or the reason there is none. */
import { readVcards, type Reading } from "./vcard";

const HOW =
  "To get a .vcf: on iCloud.com open Contacts, select all of them and choose Export vCard. On Android, open Google Contacts, tap Fix & manage, then Export to file.";

export type Opened = { reading: Reading; skipped: string[] };

const together = (readings: Reading[]): Reading => {
  const leftOut: Record<string, number> = {};
  for (const reading of readings) {
    for (const [name, count] of Object.entries(reading.leftOut)) leftOut[name] = (leftOut[name] ?? 0) + count;
  }
  return { contacts: readings.flatMap(({ contacts }) => contacts), photos: readings.reduce((sum, { photos }) => sum + photos, 0), leftOut };
};

function whyNot(file: File, reading: Reading | null): string {
  if (file.size === 0) return `This file is empty. ${HOW}`;
  if (!reading) return `This is not a contacts file. ${HOW}`;
  return `There is no contact in this file. ${HOW}`;
}

/** A string says why none of them gave a contact. */
export async function openFiles(files: readonly File[], onRead: (done: number) => void): Promise<Opened | string> {
  const readings: Reading[] = [];
  const skipped: string[] = [];
  let why = "";
  for (const [i, file] of files.entries()) {
    const bytes = await file.arrayBuffer().then((buffer) => new Uint8Array(buffer), () => null);
    const reading = bytes && readVcards(bytes);
    if (reading && reading.contacts.length > 0) readings.push(reading);
    else {
      skipped.push(file.name);
      why ||= bytes ? whyNot(file, reading) : "This could not be read. If it is a folder, open it and choose the files inside.";
    }
    onRead(i + 1);
  }
  return readings.length > 0 ? { reading: together(readings), skipped } : why;
}
