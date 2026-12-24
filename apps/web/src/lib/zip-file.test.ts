import { strToU8, zipSync } from "fflate";
import { describe, expect, test } from "vitest";
import { nameOf, openZip, ZipError } from "./zip-file";

const TEXT = "Ana: see you at the lake. ".repeat(40);
const zipOf = (bytes: Uint8Array) => new Blob([bytes as BlobPart]);
const SAMPLE = zipSync({ "chat/_chat.txt": strToU8(TEXT), "chat/photo ção.jpg": [strToU8("not really a photo"), { level: 0 }], "empty/": new Uint8Array() });

describe("openZip", () => {
  test("lists the files, not the folders, and reads one packed and one stored", async () => {
    const entries = await openZip(zipOf(SAMPLE));
    expect(entries.map(({ path }) => path)).toEqual(["chat/_chat.txt", "chat/photo ção.jpg"]);
    expect(entries[0].size).toBe(TEXT.length);
    expect(await (await entries[0].read()).text()).toBe(TEXT);
    expect(await (await entries[1].read()).text()).toBe("not really a photo");
    expect(nameOf(entries[1].path)).toBe("photo ção.jpg");
  });

  test("finds the list behind a comment", async () => {
    const comment = strToU8("made on a phone");
    const withComment = new Uint8Array([...SAMPLE, ...comment]);
    withComment[SAMPLE.length - 2] = comment.length;
    expect(await openZip(zipOf(withComment))).toHaveLength(2);
  });

  test("says no to what is not a zip and to one that was cut", async () => {
    await expect(openZip(zipOf(strToU8("hello")))).rejects.toThrow(ZipError);
    await expect(openZip(zipOf(SAMPLE.slice(0, -30)))).rejects.toThrow(ZipError);
  });

  test("says which file has a password", async () => {
    const locked = SAMPLE.slice();
    const view = new DataView(locked.buffer);
    const list = view.getUint32(locked.length - 22 + 16, true);
    view.setUint16(list + 8, view.getUint16(list + 8, true) | 1, true);
    const [entry] = await openZip(zipOf(locked));
    await expect(entry.read()).rejects.toThrow("_chat.txt has a password");
  });

  test("reads the sizes of a list written for more than four gigabytes", async () => {
    const entries = await openZip(zipOf(asZip64(SAMPLE)));
    expect(await (await entries[0].read()).text()).toBe(TEXT);
  });
});

/** The same zip with its list found the long way, as a phone writes it past 4 GB. */
function asZip64(zip: Uint8Array): Uint8Array {
  const end = zip.length - 22;
  const old = new DataView(zip.buffer, zip.byteOffset);
  const [length, start] = [old.getUint32(end + 12, true), old.getUint32(end + 16, true)];
  const large = new Uint8Array(56 + 20 + 22);
  const view = new DataView(large.buffer);
  view.setUint32(0, 0x06064b50, true);
  view.setBigUint64(40, BigInt(length), true);
  view.setBigUint64(48, BigInt(start), true);
  view.setUint32(56, 0x07064b50, true);
  view.setBigUint64(64, BigInt(end), true);
  view.setUint32(76, 0x06054b50, true);
  view.setUint32(76 + 12, 0xffffffff, true);
  view.setUint32(76 + 16, 0xffffffff, true);
  return new Uint8Array([...zip.subarray(0, end), ...large]);
}
