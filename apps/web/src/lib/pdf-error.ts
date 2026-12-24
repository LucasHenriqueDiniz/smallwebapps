/**
 * What to tell a visitor when pdf-lib refuses a file.
 *
 * Load PDFs without `ignoreEncryption`. pdf-lib cannot decrypt: with that flag a
 * file that merely restricts printing still loads, and then merges as blank
 * pages or saves as a file that asks for a password nobody has.
 */
export function pdfErrorMessage(error: unknown): string {
  const reason = error instanceof Error ? error.message : "";
  if (reason.includes("is encrypted")) {
    return "This PDF is encrypted or restricts editing. Remove the protection first, then try again.";
  }
  // The code point, not the character next to it, which pdf-lib garbles for emoji.
  const missingLetter = reason.match(/cannot encode .* \((0x[0-9a-f]+)\)/is)?.[1];
  if (missingLetter) {
    return `The PDF is fine, but the font this tool writes with has no "${String.fromCodePoint(Number(missingLetter))}". It covers Western European letters, numbers and common punctuation. Change the text and try again.`;
  }
  return "This PDF could not be read. The file may be damaged.";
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

/** A file that cannot be a PDF tool's to work on, and why. */
export const unusablePdf = {
  damaged: "This PDF is damaged and could not be opened.",
  foreign: "This PDF is locked with a certificate or by the shop that sold it, not with a password. It does not open here.",
  "not-a-pdf": "This is not a PDF.",
  unreadable: "This could not be read. If it is a folder, open it and choose the PDFs inside.",
} as const;
