/**
 * What to tell a visitor when pdf-lib refuses a file.
 *
 * Load PDFs without `ignoreEncryption`. pdf-lib cannot decrypt: with that flag a
 * file that merely restricts printing still loads, and then merges as blank
 * pages or saves as a file that asks for a password nobody has.
 */
export function pdfErrorMessage(error: unknown): string {
  return error instanceof Error && /is encrypted/.test(error.message)
    ? "This PDF is encrypted or restricts editing. Remove the protection first, then try again."
    : "This PDF could not be read. The file may be damaged.";
}

/**
 * For pages pdf.js drew without one of their images. An unreadable image is not a
 * bad scan, so the visitor is not sent off to scan the paper again.
 */
export function undecodedImageMessage(pages: number[]): string {
  const problem =
    pages.length === 1
      ? `An image on page ${pages[0]} could not be decoded, so its content is missing.`
      : `Images on pages ${new Intl.ListFormat("en").format(pages.map(String))} could not be decoded, so their content is missing.`;
  return `${problem} The scan itself may be fine. Reload the page and try again. If that does not help, print the PDF to a new file from another program and use that copy.`;
}
