import { readFileSync } from "node:fs";
import createQpdf from "@neslinesli93/qpdf-wasm";
import { PDFDocument } from "pdf-lib";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { isEncrypted, isPdf } from ".";
import { unlock, unlockedBytes, waysToSay } from "./unlock";

const PATH = "/file.pdf";
const wasmPath = new URL(import.meta.resolve("@neslinesli93/qpdf-wasm/dist/qpdf.wasm")).pathname;

/** The types of the package leave this one out. */
type Writes = { writeFile: (path: string, bytes: Uint8Array) => void };

const complaints: string[] = [];

async function qpdfWith(bytes: Uint8Array) {
  const qpdf = await createQpdf({ locateFile: () => wasmPath });
  (qpdf.FS as typeof qpdf.FS & Writes).writeFile(PATH, bytes);
  return qpdf;
}

async function lock(bytes: Uint8Array, open: string, owner: string): Promise<Uint8Array> {
  const qpdf = await qpdfWith(bytes);
  expect(qpdf.callMain(["--encrypt", open, owner, "256", "--print=none", "--modify=none", "--", PATH, "/open.pdf"])).toBe(0);
  return unlockedBytes(qpdf);
}

async function openWith(bytes: Uint8Array, way: readonly string[]) {
  const qpdf = await qpdfWith(bytes);
  complaints.length = 0;
  const state = unlock(qpdf, PATH, way, complaints);
  return { state, bytes: state === "open" ? unlockedBytes(qpdf) : null };
}
const open = (bytes: Uint8Array, password: string) => openWith(bytes, waysToSay(password)[0]);

describe("a PDF with a password", () => {
  const plain = new Uint8Array(readFileSync(new URL("../../../public/samples/scan.pdf", import.meta.url)));
  let locked: Uint8Array;

  beforeAll(async () => {
    vi.spyOn(console, "error").mockImplementation((line) => void complaints.push(String(line)));
    locked = await lock(plain, "s3nha", "other");
  });

  it("opens with it, and no longer needs it", async () => {
    expect([isEncrypted(plain), isEncrypted(locked)]).toEqual([false, true]);
    const { state, bytes } = await open(locked, "s3nha");
    expect(state).toBe("open");
    expect(isEncrypted(bytes!)).toBe(false);
    // pdf-lib refuses anything still encrypted.
    expect((await PDFDocument.load(bytes!)).getPageCount()).toBe((await PDFDocument.load(plain)).getPageCount());
  });

  it("stays shut with a wrong one or with none", async () => {
    expect((await open(locked, "senha")).state).toBe("locked");
    expect((await open(locked, "")).state).toBe("locked");
  });

  it("opens without one when it only forbids printing and editing", async () => {
    const { state, bytes } = await open(await lock(plain, "", "other"), "");
    expect(state).toBe("open");
    expect(isEncrypted(bytes!)).toBe(false);
  });

  it("opens an old one whose password has accents, said the old way", async () => {
    const qpdf = await qpdfWith(plain);
    const [, old] = waysToSay("coração");
    expect(old).toEqual(["--password-mode=hex-bytes", "--password=636f7261e7e36f"]);
    // Encrypting takes the bytes as they come, so the old letters go in as bytes too.
    expect(qpdf.callMain(["--allow-weak-crypto", "--password-mode=hex-bytes", "--encrypt", "636f7261e7e36f", "6f", "128", "--", PATH, "/open.pdf"])).toBe(0);
    const locked = unlockedBytes(qpdf);
    expect((await open(locked, "coração")).state).toBe("locked");
    expect((await openWith(locked, old)).state).toBe("open");
    expect(waysToSay("s3nha")).toHaveLength(1);
    expect(waysToSay("пароль")).toHaveLength(1);
  });

  it("says when the lock is not a password at all", async () => {
    const text = Buffer.from(locked).toString("latin1");
    expect(text).toContain("/Filter /Standard");
    const foreign = new Uint8Array(Buffer.from(text.replace("/Filter /Standard", "/Filter /Adobe.Pu"), "latin1"));
    expect((await open(foreign, "s3nha")).state).toBe("foreign");
  });

  it("is not claimed for a PDF that only mentions the word", () => {
    const says = (words: string) => isEncrypted(new TextEncoder().encode(words));
    expect([says("(how /Encrypt works) Tj"), says("<< /Root 1 0 R /Encrypt 12 0 R >>"), says("/Encrypt<</Filter/Standard")]).toEqual([false, true, true]);
  });

  it("is told apart from a damaged file", async () => {
    expect((await open(plain.slice(0, plain.length / 3), "")).state).toBe("damaged");
    expect(isPdf(plain)).toBe(true);
    expect(isPdf(new TextEncoder().encode("PK not a pdf"))).toBe(false);
  });
});
