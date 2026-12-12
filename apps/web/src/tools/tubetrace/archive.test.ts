import { describe, expect, it } from "vitest";
import { pickHistoryFile } from "@/tools/tubetrace/archive";

const file = (path: string, text: string) => ({ path, bytes: new TextEncoder().encode(text) });

const folder = "Takeout/YouTube e YouTube Music/histórico";
// Longer than the part of the file the picker reads from the start.
const stylesheet = `<style>${".mdl-grid{display:flex}".repeat(3000)}</style>`;
const cell = (body: string) => `<div class="content-cell">${body}</div>`;
const views = stylesheet + cell('Watched <a href="https://www.youtube.com/watch?v=aaa">A video</a>').repeat(40);
const searches =
  stylesheet + cell('Searched for <a href="https://www.youtube.com/results?search_query=lofi">lofi</a>').repeat(40);

describe("pickHistoryFile", () => {
  it("takes the views over the searches when the names are translated, in either order", () => {
    const files = [
      file(`${folder}/histórico-de-pesquisa.html`, searches),
      file(`${folder}/histórico-de-visualização.html`, views),
    ];
    expect(pickHistoryFile(files).name).toContain("visualização");
    expect(pickHistoryFile([...files].reverse()).name).toContain("visualização");
  });

  it("does the same for JSON, where Takeout escapes the equals sign", () => {
    const item = (title: string, url: string) => `[{"title": "${title}", "titleUrl": "https://www.youtube.com/${url}"}]`;
    const picked = pickHistoryFile([
      file(`${folder}/histórico-de-pesquisa.json`, item("Pesquisou lofi", "results?search_query\\u003dlofi")),
      file(`${folder}/histórico-de-visualização.json`, item("Assistiu a Um vídeo", "watch?v\\u003daaa")),
    ]);
    expect(picked.name).toContain("visualização");
  });

  it("still goes by the English name first", () => {
    const picked = pickHistoryFile([
      file("Takeout/YouTube and YouTube Music/history/search-history.html", searches),
      file("Takeout/YouTube and YouTube Music/history/watch-history.html", views),
    ]);
    expect(picked.name).toContain("watch-history.html");
  });

  it("says so when the archive has no history", () => {
    expect(() => pickHistoryFile([file("Takeout/archive_browser.csv", "a,b")])).toThrow("No YouTube watch history");
  });
});
