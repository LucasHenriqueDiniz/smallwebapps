import { jsPDF } from "jspdf";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { pdfErrorMessage, undecodedImageMessage } from "@/lib/pdf-error";

const load = async (data: ArrayBuffer) => {
  try {
    await PDFDocument.load(data);
    return "loaded";
  } catch (error) {
    return pdfErrorMessage(error);
  }
};

const messageOf = (action: () => void) => {
  try {
    action();
    return "no error";
  } catch (error) {
    return pdfErrorMessage(error);
  }
};

describe("pdfErrorMessage", () => {
  it("names the encryption on a file that opens without a password but restricts editing", async () => {
    const restricted = new jsPDF({
      encryption: { userPassword: "", ownerPassword: "owner", userPermissions: ["print"] },
    });
    expect(await load(restricted.output("arraybuffer"))).toContain("encrypted");
    expect(await load(new jsPDF().output("arraybuffer"))).toBe("loaded");
  });

  it("says the file could not be read when it is not a PDF", async () => {
    expect(await load(new TextEncoder().encode("not a pdf").buffer)).toContain("could not be read");
  });

  it("blames the font, not the file, for text the font has no letters for", async () => {
    const page = (await PDFDocument.create()).addPage();
    const draw = (text: string) => () => page.drawText(text);
    expect(draw("São Tomé £5")).not.toThrow();
    expect(messageOf(draw("ЧЕРНОВИК"))).toMatch(/^The PDF is fine, .* has no "Ч"/);
    expect(messageOf(draw("OK 👍"))).toContain('has no "👍"');
  });
});

describe("undecodedImageMessage", () => {
  it("names the pages", () => {
    expect(undecodedImageMessage([2])).toMatch(/^An image on page 2 could/);
    expect(undecodedImageMessage([1, 2, 5])).toMatch(/^Images on pages 1, 2, and 5 could/);
  });
});
