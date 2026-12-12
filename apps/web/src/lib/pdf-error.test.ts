import { jsPDF } from "jspdf";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { pdfErrorMessage } from "@/lib/pdf-error";

const load = async (data: ArrayBuffer) => {
  try {
    await PDFDocument.load(data);
    return "loaded";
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
});
