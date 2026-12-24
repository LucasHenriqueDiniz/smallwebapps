import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { OPENS } from "@/lib/file-kind";
import { historyFileIn } from "./read-file";

const read = (content: BlobPart, name: string, type = "") => historyFileIn(new File([content], name, { type }));

describe("historyFileIn", () => {
  it.each(OPENS.tubetrace)("takes a .%s, like the home page says", async (ending) => {
    const answer = await read("x", `file.${ending}`).then(({ text }) => text, (reason: Error) => reason.message);
    expect(answer).toMatch(/^x$|archive could not be opened/);
  });

  it.each(["watch-history.html", "watch-history.htm", "WATCH-HISTORY.HTM"])("reads %s as a page", async (name) => {
    expect(await read("<p>", name)).toEqual({ isJson: false, text: "<p>" });
  });

  it("finds the history in a zip, .htm too", async () => {
    const page = '<div class="content-cell">Watched <a href="https://www.youtube.com/watch?v=1">One</a></div>';
    const zip = zipSync({ "Takeout/YouTube/history/watch-history.htm": strToU8(page) });
    expect(await read(zip as BlobPart, "takeout.zip")).toEqual({ isJson: false, text: page });
  });

  it("says what it takes when it is something else", async () => {
    await expect(read("x", "letter.docx")).rejects.toThrow("Use a Google Takeout");
  });
});
