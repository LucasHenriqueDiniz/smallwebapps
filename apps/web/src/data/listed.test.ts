import { describe, expect, test } from "vitest";
import { listedGuides } from "./guides";
import { homeGuideSlugs } from "./home";
import { isIndexable } from "./indexing";
import { TOOL_NAV_ORDER, listedApps, listedCategories, listedInCategory, navGuideSlugs, navGuides } from "./listed";

describe("listed tools", () => {
  test("are exactly the indexable tools: 5 on 2026-11-15, and the first wave of new ones since 2026-12-24", () => {
    expect(listedApps.every((app) => isIndexable(app.slug))).toBe(true);
    expect(listedApps.map((app) => app.slug).sort()).toEqual([
      "arrange-pdf-pages", "audio-cutter", "blur-photo", "compress-video", "email-file-viewer", "exif-viewer", "heic-to-jpg", "image-to-text", "instagram-unfollowers", "passport-photo", "pdf-ocr", "photo-to-scan", "qr-code-generator", "redact-pdf", "remove-photo-metadata", "searchable-pdf", "sign-pdf", "spotify-history", "trim-video",
      "tubetrace", "unlock-pdf", "vcf-to-csv", "whatsapp-chat-viewer",
    ]);
  });

  test("leave out every category that has nothing indexable", () => {
    expect(listedCategories).toEqual(["PDF Tools", "Image / Inspection", "Data Tools", "YouTube / Data", "Social / Data", "Video Tools", "Audio Tools", "Music / Data"]);
  });

  test("group back into the same set by category", () => {
    const grouped = listedCategories.flatMap((category) => listedInCategory(category));
    expect(grouped).toHaveLength(listedApps.length);
  });
});

describe("navigation order", () => {
  test("places every listed tool, and names no unlisted one", () => {
    expect([...TOOL_NAV_ORDER].sort()).toEqual(listedApps.map((app) => app.slug).sort());
  });

  test("footer guides are exactly the listed guides", () => {
    expect([...navGuideSlugs].sort()).toEqual(listedGuides.map((guide) => guide.slug).sort());
    expect(navGuides).toHaveLength(listedGuides.length);
  });

  test("the home page names only listed guides", () => {
    expect(listedGuides.map((guide) => guide.slug)).toEqual(expect.arrayContaining(homeGuideSlugs));
  });
});
