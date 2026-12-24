/** Puts several finished files in one zip. They are stored as they are: photos and PDFs do not get smaller. */

/** "photo.jpg", then "photo (2).jpg": a zip with two files of one name loses the first. */
export function uniqueNames(names: readonly string[]): string[] {
  const seen = new Set<string>();
  return names.map((name) => {
    const [, stem, extension] = name.match(/^(.*?)(\.[^.]*)?$/s) ?? ["", name, ""];
    let unique = name;
    for (let copy = 2; seen.has(unique.toLowerCase()); copy++) unique = `${stem} (${copy})${extension ?? ""}`;
    seen.add(unique.toLowerCase());
    return unique;
  });
}

export async function zipFiles(files: readonly File[], name: string): Promise<File> {
  const { Zip, ZipPassThrough } = await import("fflate");
  const names = uniqueNames(files.map((file) => file.name));
  const parts: BlobPart[] = [];
  const zip = new Zip((error, part) => {
    if (error) throw error;
    parts.push(part as BlobPart);
  });
  // One at a time, so a hundred photos are never all in memory twice.
  for (const [i, file] of files.entries()) {
    const entry = new ZipPassThrough(names[i]);
    zip.add(entry);
    entry.push(new Uint8Array(await file.arrayBuffer()), true);
  }
  zip.end();
  return new File(parts, name, { type: "application/zip" });
}
