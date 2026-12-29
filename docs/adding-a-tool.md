# Adding a tool

Every file a new tool touches, in the order that works. `image-to-text` is the example to copy: it uses
everything below. Paths are inside `apps/web/src` unless they say otherwise.

First, the go-ahead: the tool is in the current wave of `docs/plans/new-tools/README.md`. Waves are the
owner's call, and a wave waits for him to see the one before it.

**1. The tool itself, in `tools/{slug}/`.**
- `{Name}App.tsx` is the React island. The work that can be tested without a page goes in plain `.ts` files
  beside it, each with its `.test.ts`. Vitest does not pick up `.test.tsx`.
- Import a heavy library inside the function that needs it, not at the top of the file.
- Mount it in `components/tools/ToolMount.astro`: the import, the line with the slug, and `ALL_SLUGS`.
  Without the last one the page says "Tool coming soon" under the tool.

**2. The ant, if it takes a file.**
- Open with `DropZone` and `useTrip`. Call `await start(name)`, then `goTo` with the real share of the work,
  then `await arrive()`, and `rest()` in the same update that shows the result.
- A file that will not do gets `giveBack()` and an error that says why and what to use instead.
- Put `data-result` on each part of the result and call `useLanding`.
- `multiple` on `DropZone` takes many files at once, and `lib/zip-files.ts` hands many back.
- `lib/zip-file.ts` lists a zip and cuts out one file at a time, whatever its size.
- A PDF is shown with `components/tools/pdf/PdfPage.tsx`, asked for its password with `PasswordForm.tsx` beside it, and
  opened or repaired by `lib/qpdf/`.
- `useHandedFile` receives a file dropped on the home page. `OPENS` in `lib/file-kind.ts` is the only list of which tool opens which file: the home page offers by it, `acceptOf` gives it to the file picker, and a tool that goes by the name asks `opens` or `endingOf`. Do not write a second list in the tool.

**3. Colour and drawing.**
- `data/tool-looks.ts`: the colour of its kind of file, an icon and a short name for the bar. A new kind of
  file needs a new tone in `styles/global.css`, light and dark, and a drawing in `components/site/FileObject.tsx`.
  The type checker then asks for the rest: `PAPERS` in `lib/logo.ts`, `SKIES` in `lib/og-image.ts` and `LOADS` in
  `DropZone.tsx`. It does not ask for the bar on the home page, `.dock .tone-*` in `pages/index.astro`.
- `components/apps/ToolArt.astro`: a drawing of what it hands back. `pages/index.astro`: its line in `outcome`.

**4. Text and structured data, in `data/catalog/{slug}.ts`,** added at the end of `data/apps.ts`. Nobody writes the JSON-LD by hand; the page builds it from here.
- `longDescription` is the text under the title: two or three sentences. `features` shows only in the data.
- `faq` is on the page and in the data: questions somebody would ask, three to five.
- `content` has `howToUse`, `limitations` and `privacy`. Say each fact once. Leave `faqExpanded` out.
- `seo` has the title and the description. The share image is made from the entry.
- A new `category` also goes in `schemaCategoryByLabel` in `ToolLayout.astro` and `CATEGORY_ORDER` in `data/listed.ts`.
- Anything it downloads or sends goes in section 2 of `pages/privacy.astro`, with the date. If it can
  wait for a press, make it wait.

**5. Listed or not.** A new slug is indexed unless it is in `COMMODITY`, in `data/indexing.ts`. A listed one needs a
place in `TOOL_NAV_ORDER` and in `data/listed.test.ts`. The menu, the footer, the sitemap and the counts follow.

**6. Before the pull request.** The commands are under "Validation" in `CLAUDE.md`, both validators included.
Then, on the preview, at 390 and 1280 px, light and dark: a good file, a bad one, a second one over the
first, the keyboard, less motion, and the same file dropped on the home page. The Network tab must show
nothing as large as the file. Block the ad hosts in any automatic test. Merging publishes.
