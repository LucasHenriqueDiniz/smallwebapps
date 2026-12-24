import { unzipSync } from "fflate";
import { expect, it } from "vitest";
import { uniqueNames, zipFiles } from "./zip-files";

it("keeps both files when two have the same name", async () => {
  const zip = await zipFiles([new File(["one"], "photo.jpg"), new File(["two"], "Photo.jpg")], "all.zip");
  const files = unzipSync(new Uint8Array(await zip.arrayBuffer()));
  expect(Object.entries(files).map(([name, bytes]) => [name, new TextDecoder().decode(bytes)])).toEqual([
    ["photo.jpg", "one"],
    ["Photo (2).jpg", "two"],
  ]);
});

it("numbers names with no extension, and does not reuse a number that is taken", () => {
  expect(uniqueNames(["a", "a", "a (2)", "b.tar.gz", "b.tar.gz"])).toEqual(["a", "a (2)", "a (2) (2)", "b.tar.gz", "b.tar (2).gz"]);
});
