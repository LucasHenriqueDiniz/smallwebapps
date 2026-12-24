/** Some browsers still read from the address after the click returns. */
const READ_BY_MS = 10_000;

/** Hands a file made on the page to the browser, to be saved like a download. */
export function saveFile(file: File) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), READ_BY_MS);
}
