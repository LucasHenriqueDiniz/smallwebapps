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
