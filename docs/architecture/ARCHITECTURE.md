# Architecture

`apps/web` is the Small Web Apps Astro site and the only product this repo builds: Astro owns
routing, SEO pages and static content, React islands own interactive tool surfaces. The coding rules
that shape all of it are not on disk — they ship as `hexagram` plugin skills, as `CLAUDE.md`
explains.

## Decisions

Newest first. A superseded decision stays, marked — knowing why an alternative lost is worth as
much as knowing why the winner won.

### 2026-12-31 — Waves go out without the owner, with a gate

**Status.** Accepted, by the owner, on 2026-12-24. It replaces the part of the decision below that made each wave
wait for him.

**Context.** He asked for the rest of the list to go out by itself, slowly, one wave a week. Another site of his left
Google after it published 52 pages in 4 days, so going alone needs something that says stop.

**Decision.**
- Before a wave, the index is read, and the rules in `docs/plans/new-tools/README.md` say whether anything goes out.
  What was read stays in the table there.
- Tools go out two at a time, each pair in a pull request of its own, so one can be taken back without the others.
- Code of one model is reviewed by another, and defects that come back are kept in `docs/defeitos.md`.
- What wave 2 brought in, fetched only when a file asks for it: libheif in WebAssembly (LGPL-3.0, its files served
  unchanged, from a worker) opens HEIC where the browser cannot; postal-mime (MIT-0), msgreader (Apache-2.0) and
  decompressrtf (BSD-2-Clause) open mail.
- Three more families have a colour: sound is pink, spreadsheets are lime and mail is yellow.
- A redacted PDF is a new file made of pictures of the pages, always. Keeping the text of the pages without a box was
  built and taken out: two reviews found eight ways for the covered words to stay in the file.
- A file dropped on the home page stays in the browser's storage until the visitor leaves the tool, because Safari
  loses it when it is deleted sooner.

**What this rules out.** A wave when the numbers cannot be read, and catching up on a week that stopped.

### 2026-12-24 — New tools are open again, in waves

**Status.** Accepted, by the owner.

**Context.** The site showed five tools. The owner called that ridiculous and asked for about a hundred useful,
simple ones. The decision of 2026-11-15 had ruled out any new PDF, image or creator-tool page, to give Google
one cluster to judge.

**Decision.**
- That ban is lifted. The list is `docs/plans/new-tools/README.md`: 108 tools in order of value.
- They come out in waves. The first is eight tools, and the next waits for the owner to look at it. Another
  site of his dropped out of Google after 52 pages in 4 days.
- A tool needs a job of its own, has to run whole in the browser, and has to beat what the first results do
  today. No page for a size or a format of a tool that exists. Those were doorway pages, retired on 2026-10-18.
- The home page, the menu and the footer were built for five tools. The bar on the home page is now one row that
  scrolls, the menu has two columns, and the footer links kinds of file instead of every tool. Each tool stays
  one click from every page through the menu.
- A new tool's text lives in `data/catalog/{slug}.ts`, the layout decided on 2026-09-05 for the whole catalog.
- What wave 1 brought in, all of it fetched only when a file asks for it and all of it free to use here: qpdf in
  WebAssembly (Apache-2.0) takes the password off a PDF, in a worker. `mediabunny` (MPL-2.0) reads and writes video
  with the encoder the browser already has, so no ffmpeg of 30 MB. Three handwriting fonts (OFL) type a signature.
- Two more families have a colour: chats and followers are green, video is blue-green.

**What this rules out.** A second wave without the owner (superseded on 2026-12-31), and a tool that needs a server, a key or an account.

### 2026-12-24 — The pages say only what helps

**Status.** Accepted, by the owner.

**Context.** Most of the text was written to pass the AdSense review, which refused the site for low value.
The verdict asks for real interest from visitors, and the site has none to show yet. The owner's reading is
that the problem was never the length of the pages.

**Decision.** A page keeps the steps, the limits, the privacy note and the questions somebody would ask, each
said once. Use-case lists are gone from every tool, listed or not, and so is the field that held them. The
listed tools also lost the sections on how the engine works. A guide keeps what answers its title. Addresses,
titles, descriptions, headings (H1) and structured data types did not change, and neither did the sections
that answer what people already search for: seeing the Recap of a past year, exporting the history and
reading `watch-history.json`.

**What this rules out.** A minimum number of words for a page, as a goal or as a check.

### 2026-12-23 — One look for the site: files on a desk, and the home page takes the file

**Status.** Accepted. The owner approved the look and had PR #75 published on 2026-12-24, which closed the
Search reading of `docs/plans/organic-traffic/slice-07-gate.md` three days early.

**Context.** The owner called the guides ugly, the home page generic, and the watch history page short
of things worth looking at. Two directions were drawn; he asked for a mix of both.

**Decision.**
- The home page takes a file, names what the site can do with it and hands it to the tool. The file
  waits in IndexedDB for at most two minutes (`lib/handoff.ts`), and the tool deletes it on pick-up.
  A URL cannot carry it, and a server would break the promise in the title.
- Each file type has a colour (`data/tool-looks.ts`): red for YouTube, orange for pictures, purple for
  PDF. The orange sticker marks the promise in the home title and anything invented.
- No tool is the favourite. The first draft put YouTube right under the top of the home page, and the
  owner turned that down: it is one tool of a box that will grow. Every tool gets a tile of the same size in the home page and in `/apps/`
  (`ToolTile`, `ToolArt`), in the order of `TOOL_NAV_ORDER`, where kinds of file alternate. The
  YouTube guides stay one click from every page, folded in the footer, because the decision of
  2026-11-15 on Search work stands: what changed is what a visitor sees first, not what is indexed.
- TubeTrace opens on a rewind of the year: nine SVG posters of 1080 by 1350, the same drawing on the
  page and in the saved file. The detailed report comes under it. Every number has a rule the page
  states, and none needs data Takeout does not have, so there are still no hours watched.
- For a visitor's own file, video covers come from `i.ytimg.com`, with no key, only after they ask
  (`tubetrace/covers.ts`), because asking tells YouTube what they watched. A channel wears the cover of
  its most opened video. The real picture of a channel takes a Google key or a server of ours, which
  would see who the visitor watches. That was refused.
- An opened example loads its pictures by itself, video covers and channel pictures both: it is the same
  for every visitor, so it tells YouTube nothing about them. They are asked for near the screen, without
  cookies or referrer, from the address YouTube serves them at, and never copied here.
- The tool's page opens on the example, a year at a time (`tubetrace/report/reel/`). There the pictures
  wait for a yes to the cookie banner (`lib/consent.ts`), and our drawings show until then and after a
  no: nobody's IP address goes to YouTube for having opened the page.
- The example is a made-up viewer opening real videos, from a fixed seed (`tubetrace/sample.ts`), run
  through the same code as a real file and labelled on every screen. The first one had invented
  channels too, and the owner turned it down: nobody recognised what the cards were counting. The
  channels (`sample-videos.ts`) are known around the world, suit any age and stay away from politics
  and public rows. The page says they have nothing to do with the site, keeps no copy of their pictures, and
  names none of them on the home page. A real person's history was not an option.
- The logo is an ant carrying a file (`lib/logo.ts`), chosen among four. One drawing serves the header,
  the icon files and the share cards, and a second one, with fewer legs and a larger page, serves the
  16 pixels of a tab, where the first turned to noise.
- The ant is also the mascot, drawn in parts that move (`antRig`, `styles/ant.css`), and it shows only
  where it has a job. It waits beside the file on a tool's panel, carries the file in and brings the
  result out, stands by a finished job, looks around on the 404 and in a search that finds nothing, and
  walks into the footer, one ant for each tool. The home page and the pages of text get no other.
- A file going in is one animation for the five tools (`components/tools/trip/`), and the ant's walk is
  the progress bar: where it stands is the share of the work that is done. It never holds the work up
  by more than the second it needs to be seen, a press or Esc skips it, and whoever asks for less
  motion gets a plain bar. A file that will not do is carried back, and the page says why.
- Guide text moved to `data/guide-content/`, one file per guide, away from the template that draws it.

**What this rules out.** Tool windows drawn as desktop windows, category menus in the header, and a
second search box in the home page. Also a request to YouTube about a visitor's own file before they
press the button, before they open the example or accept the banner, or from a page that is not the tool's.

### 2026-11-15 — Search work goes to the YouTube Takeout cluster, and the index narrows to it (proposed)

**Status.** Proposed. The owner chose **option A** on 2026-11-15. It binds when the plan merges.

**Context.** The site has 1 click in its Search history and 0 in the last 90 days. AdSense waits for
real clicks (2026-10-18, amended). Between 2026-10-18 and 2026-11-15 the index grew from 14 to 33 of
47 sitemap URLs, while impressions over 28 days fell from 96 to 25. Of the 19 URLs newly indexed, 15
drew none. Google is declining the PDF tools: 8 of 10 are out, and 5 went from "Discovered" back to
"unknown" after indexing was requested. Their head terms carry six-figure volume, Hard difficulty and
brand-navigation result pages. The one cluster Google has shown is YouTube Takeout: `/apps/tubetrace/`
drew 154 of the site's 198 impressions in 90 days. It fell in the week of 2026-10-19, for reasons
not established. Its result pages have openings, and since YouTube's own Recap (2025-12-02) there
is a December peak for past years and "not showing". Evidence:
`docs/research/2026-11-15-organic-traffic/`.

**Decision.**
- New Search work goes to the YouTube Takeout cluster only: a recap for any year in TubeTrace, a
  guide for the recap intents, and the export and file-format guides made the most accurate answer.
  No page targets "youtube watch history analyzer" or "stats", where three exact-match domains hold
  1–3.
- **Option A (chosen):** the index narrows to TubeTrace, four privacy tools (`image-to-text`,
  `pdf-ocr`, `searchable-pdf`, `exif-viewer`) and seven guides. 21 tools and 4 guides move to
  `noindex, follow`, unlisted and still served, the same mechanism as the 114 of 2026-10-18.
  Sitemap 47 → 20.
- **Option B (not chosen):** the 28 stay indexed. Only the guides about already-unlisted tools are
  cut. It was kept as the low-risk alternative. It lost because Google's own index verdict on the PDF
  tools, and the 14 impressions the 12 image tools drew in 90 days, gave it nothing to protect.
- Either way, three pages merge behind a 301 (`screenshot-to-text` → `image-to-text`,
  `image-metadata` → `exif-viewer`, the how-to-analyze guide → `/apps/tubetrace/`). A guide is
  listed if and only if it is indexable, as tools are.
- After the recap guide ships, the cluster's index state at day 28 and its impressions and clicks
  over days 14–42 decide whether to build more, hold, or stop adding pages. The same gate proposes
  the click count that triggers the AdSense review.

**What this rules out.** Any new PDF, image or creator-tool page (lifted on 2026-12-24). Competing on head terms. Deleting
the cut tools. Google calls deletion "a last resort", and `noindex` does the same job in Search
while staying reversible one slug at a time. An "hours watched" figure, because Takeout records no
durations. What would reopen the cut: Google indexing and showing a cut tool's page anyway (it stays
served), or the gate's "stop" row, which would mean narrowing did not help and the judgement is
site-level. Pitch: `docs/pitches/organic-traffic.md`. Plan: `docs/plans/organic-traffic/`.

### 2026-10-18 — The site links only the tools it indexes, and the size variants are retired

**Context.** AdSense has held smallwebapps.com at *Needs attention: Low value content* since its
2026-08-27 review. The response to that review, `indexing.ts`, took 114 of 142 tools out of Google
Search with `noindex, follow` and kept them linked everywhere. On 2026-10-18 the home page linked 13
of them, the header menu 8 on every page, `/apps/` all 114, and related-tool blocks and one guide
the rest. AdSense says it "may review all pages of your site", and `noindex` is documented only as a
Search rule. So a reviewer still walks through the tools the site itself judged not worth indexing.
Measured: of the five categories, Developer Tools (54 tools) and Data Tools (41) have **no**
indexable tool at all. Evidence: `docs/research/2026-10-18-adsense-low-value-review/`.

**Decision.** Owner's ruling, 2026-10-18:

- **A tool is linked from navigation if and only if it is indexable.** That covers the header menu,
  header search, the home page, `/apps/`, related-tool blocks and guide calls to action. The 114
  stay live at their URLs, `noindex, follow`, reachable by anyone who already has the link. Developer
  Tools and Data Tools disappear from navigation as a consequence; the site presents 28 tools in
  three categories.
- **The 12 size and format variants are retired.** Each URL answers 301 to the tool it wraps:
  `pdf-compress`, `image-optimize` or `image-to-text`. The four PDF variants promised a target size
  that the code never aimed at.
- **The home page is positioned on local processing**, "nothing is uploaded", not on "tools for
  data and developers".
- **The AdSense review is requested as soon as these are live in production**, without waiting for
  an indexing threshold. No source ties Search indexing to approval, and none documents a penalty
  for asking again.

**Amended the same day: the review waits for user interest.** The fourth point above is
superseded. Just before the review was requested, the AdSense verdict panel for the site was read
for the first time. It requires "um nível de interesse do usuário que apoie uma parceria de
publicidade comercial" and asks whether the site "gera e mantém o interesse genuíno do usuário".
The site had 0 clicks in 90 days. The owner ruled to request the review once Search Console shows
real clicks, not straight after the deploy. Evidence:
`docs/research/2026-10-18-adsense-low-value-review/fetches/adsense-site-detail-panel.md`.

**What this rules out.** Deleting the 114: Google calls deletion "a last resort", and unlisting does
the same work for a reviewer while staying reversible one line at a time in `indexing.ts`. Keeping
them listed behind `noindex`, the state that was rejected. Keeping the variants as `noindex` pages,
which leaves pages Google's own doorway definition describes. Waiting for most of the 47 sitemap
URLs to be indexed before asking — 14 were on 2026-10-18 — with no evidence that it changes the
outcome. Reversing the unlisting means moving a slug out of `COMMODITY` in `indexing.ts`, which
re-indexes and re-links it together; the two cannot drift apart. Pitch:
`docs/pitches/adsense-low-value-review.md`. Plan: `docs/plans/adsense-low-value-review/`.

### 2026-09-05 — The app catalog becomes one module per tool behind a barrel

**Context.** The 2026-09-03 ruling below bound `apps/web/src/data/apps.ts` to `clean-code`'s
1500-line hard limit and left the layout open. Measured on this branch off `d8508be`: 9088 lines,
**129** entries in `apps` (lines 3-8333), **13** in `seoClusterApps` (8335-9084, not exported,
merged into `apps` by `apps.push(...)` on line 9086), `appMap` on 9088; entries run 57-136 lines,
mean 63.8. All eight importers under `apps/web/src` consume the entire array.

**Decision.** The import surface stays at `apps/web/src/data/apps.ts`, which shrinks to ~20 lines and
composes `[...coreApps, ...seoClusterApps]`. The 129 entries become one module each under
`apps/web/src/data/catalog/`, registered in a ~135-line `catalog/index.ts`; the 13 long-tail variants
become `apps/web/src/data/seo-clusters/` with its own index, and stay a separate array. **All eight
import statements are unchanged, byte for byte** — that is the point of keeping a real `apps.ts`
rather than a directory barrel.

**What this rules out.** Splitting by category, which the measurements kill outright: three of the
five files would still breach the hard limit (Developer Tools 3268 lines, Data Tools 2507, Image /
Inspection 1722). Extracting `seoClusterApps` alone, which leaves 8340 lines and is folded into the
move as one of its steps rather than treated as a layout. Astro content collections, available since
the repo runs `astro@^5` and genuinely unused here (no `src/content/`, no collection config, no
`astro:content` import anywhere) — rejected because it changes the shape all eight importers and the
four `AppDefinition`-typed components see, and duplicates the 66-line shared interface in
`packages/data/src` as a Zod schema. Also `import.meta.glob`, which would order the catalog by
filename and change shipped output.

**The long argument, the four candidates costed one by one, the before/after import table for all
eight files, and the new `CLAUDE.md` wording: `docs/decisions/app-catalog-layout.md`.** The move
itself is `docs/plans/app-catalog-size/slice-02-move-the-catalog.md`. Until it lands, `apps.ts` is
still the single file and the six prose files that say so are still describing the truth.

### 2026-09-05 — TubeTrace is a tool of this site, and `apps/tubetrace` is deleted

**Context.** The 2026-09-03 record below — *`tubetrace.pages.dev` is the product and the source*
— read the owner as ruling that
`tubetrace.pages.dev` stays a shipping product and is the source of the embedded copy. The owner has
since said — and says it was said before — that TubeTrace should not be something separate: it is
just a tool. So the option that record listed under **What this rules out** —
*"Deleting `apps/tubetrace` and the `tubetrace` Cloudflare project"* — is the actual decision, and
everything the 2026-09-03 record built on top of the other reading falls with it.

**Decision.** TubeTrace is one of the tools of Small Web Apps, no different from the other 141. It
has one slug, `tubetrace`; one route, `/apps/tubetrace`; one implementation directory,
`apps/web/src/tools/tubetrace/`. Therefore:

- **`apps/web/src/tools/tubetrace/` is the only copy of TubeTrace in this repo, and it is
  hand-maintained source.** Measured at `d6ee4bb`: 79 tracked files, 9229 lines. It is reviewed as
  ordinary code, under the same `clean-code` limits as everything else — which it meets: the largest
  file is 728 lines (`native/components/ui/sidebar.tsx`) against a 1500-line hard limit, and 3 of the
  79 pass the 500-line soft limit. **Read that with the last section of this record**, which is the
  part worth reading twice: 78 of those 79 files sit under `native/` and are not what the site
  serves. "Hand-maintained source" describes their status, not their usefulness.
- **Of those 79 files, only one ships.** `ToolMount.astro:175` mounts
  `YouTubeWatchHistoryAnalyzerApp.tsx` — 544 lines, importing `react` and `fflate` and nothing else.
  The other 78 files, the whole 8685-line `native/` tree, are imported by nothing outside themselves:
  `git grep -n "tools/tubetrace/native" -- apps/web/src` returns hits only from inside `native/`, and
  the built island `dist/_astro/YouTubeWatchHistoryAnalyzerApp.*.js` is 14 KB with no `Dashboard`,
  `UploadSection` or `shareCard` in it. `astro check` typechecks the tree; the bundler drops all of
  it. This is measured here and settled nowhere — see below.
- **There is no second source, no generator and no drift.** Nothing has to be kept in step with
  anything, so nothing has to detect that it drifted.
- **There is no second domain.** The canonical URL of this tool is
  `https://smallwebapps.com/apps/tubetrace/`, produced by `ToolLayout.astro` like every other tool
  page. Nothing inside the React island sets a canonical of its own — measured, a `git grep -n` for
  `tubetrace.pages.dev` over `apps/web/src` returns nothing, and the only absolute URLs left under
  `apps/web/src/tools/tubetrace/` are two links to the upstream GitHub repository and two to
  `takeout.google.com`, which are ordinary outbound links and stay.
- **`apps/tubetrace` leaves the repository**, and with it `scripts/prepare-tubetrace-embed.mjs`, the
  `apps/web/public/tubetrace-app/` output, the four root `*:tubetrace` scripts, `pnpm sync:tubetrace`
  at the front of `build`, and the CI typecheck step. That closes the question the 2026-09-03 record
  left open under **What is deliberately still open** — the build step that published a bundle no
  page loads is gone, because the workspace it built is gone.

**This PR changes nothing in Cloudflare.** It stops producing and publishing the bundle; the
`tubetrace` Pages project keeps running until the owner switches it off, which is an action outside
this repository. Note the consequence while it does: `tubetrace.pages.dev` still serves the app from
whatever it last deployed, and this repo no longer contains the code behind it.

**What this rules out.**

- A generator, in either direction, and the drift detector that was to verify it. Both were answers
  to a two-copy problem that no longer exists.
- Treating `apps/web/src/tools/tubetrace/native/` as generated output. It is hand-written code and
  gets reviewed as such.
- Reading the rebrand as a patch set. The Small Web Apps wordmark, footer links, favicon, share-card
  strings and the `useState` → effect move for the locale guess in `native/components/UploadSection.tsx`
  stop being a diff against an upstream, because there is no upstream left to reconcile them with.
  They are not "what the tool says" either — all five of those files are under `native/`, which the
  last section of this record shows the site never loads. They are what a dead copy says, and the
  open question there decides whether they mean anything at all.

**What is lost, and where to find it.** `apps/tubetrace` was 98 tracked files and 14882 lines. It is
not gone, it is in git: **`d8508be`** is the last commit that carries it, and
`git show d8508be:apps/tubetrace/...` reads any file of it back.

**What this opens, and does not answer.** The whole epic — the pitch, all three slices and both
decision records — argued about which of two copies of the TubeTrace UI is the source, and none of
them checked whether either copy is on the site. Neither is. `native/` is 8685 unreferenced lines,
and the tool users actually get is a 544-line file that shares no code with it. So the deletion above
removed one dead copy and left another, and the real question was never the one being asked:
**is `native/` an abandoned port, or an unfinished one somebody means to land?** That is an owner
call — an abandoned port is 78 files to delete, an unfinished one is the next version of the tool —
and it is not made here. Until it is, `native/` stays, and the `?`-for-`ó` fix at `d6ee4bb` is a fix
to code that compiles and ships to nobody.

### 2026-09-03 — `tubetrace.pages.dev` is the product and the source; the embedded copy is generated

> **Superseded 2026-09-05** by *TubeTrace is a tool of this site, and `apps/tubetrace` is deleted*,
> above. The owner's ruling was the opposite of what this record captured: TubeTrace was never a
> separate product. The alternative this record rules out below is the one that won. Kept as
> written, because the measurements in it are correct and the reasoning is why the wrong branch
> looked right.

**Context.** `docs/pitches/tubetrace-single-source.md` established that the TubeTrace UI exists
twice with nothing producing one from the other. Re-measured on this branch, off `19367d6`:
`apps/web/src/tools/tubetrace/native/` is 78 tracked files and 8685 lines, and classifying each
file against its twin in `apps/tubetrace/src/` gives **11 byte-identical, 62 differing only by the
`@/` ↔ `@/tools/tubetrace/native/` import rewrite, and 5 genuinely divergent**. `apps/tubetrace` is
its own deployed product: it has `wrangler.toml`, a `deploy` script targeting the Cloudflare project
`tubetrace`, and canonical URLs on `tubetrace.pages.dev` in six tracked files. Which of the two
copies is the source was a product call about a second domain, so no agent could make it.

**Decision.** The owner ruled that `tubetrace.pages.dev` stays a shipping product and is the
original. Small Web Apps carries **one tool that imitates TubeTrace** — the embedded copy is
derived, not a peer. Therefore:

- `apps/tubetrace/src/` is the single source of the TubeTrace UI.
- `apps/web/src/tools/tubetrace/native/` becomes **generated output**. It stops being maintained by
  hand.
- The generator runs **`apps/tubetrace/src/` → `apps/web/src/tools/tubetrace/native/`**, one
  direction only. A fix to shared behaviour lands upstream in `apps/tubetrace/src/` and reaches the
  embed by regeneration.
- `tubetrace.pages.dev` keeps its canonical URLs. They belong to the product that is now the
  source, and nothing about this decision changes what that product publishes.

**The five divergent files.** All five are intended, all five stay as a recorded patch the
generator applies after the import rewrite — none is deleted, and none of it is drift to erase
except one string:

| file | why it differs | disposition |
|---|---|---|
| `components/Dashboard.tsx` | Small Web Apps wordmark in place of the TubeTrace one | rebrand patch |
| `components/Footer.tsx` | Small Web Apps footer links | rebrand patch |
| `components/Header.tsx` | Small Web Apps wordmark and favicon | rebrand patch |
| `components/UploadSection.tsx` | rebrand (`"TubeTrace."` → `"YouTube Watch History Analyzer"`, `/favicon.svg` → `/tubetrace-favicon.svg`) **plus** the locale guess moved out of the `useState` initializer into an effect | rebrand patch, and the SSR fix stays a patch until somebody decides whether to upstream it — reading `navigator.language` in an initializer is unsafe under prerendering, which is why `apps/web` needed the change and the standalone Vite SPA never did |
| `lib/shareCard.ts` | share-card title, filename and footer domain rebranded | rebrand patch, **with one correction**: line 108 in the embed reads `"Meu hist?rico do YouTube analisado localmente"` where the source has `"Meu histórico do YouTube analisado no TubeTrace"`. `localmente` for `no TubeTrace` is the rebrand and stays; the literal `?` for `ó` is an encoding loss from the hand copy and the generated file must not reproduce it |

**What this rules out.**

- Editing anything under `apps/web/src/tools/tubetrace/native/` by hand once the generator exists.
- The reverse direction. Regenerating `apps/tubetrace/src/` from the embed would overwrite the
  original product with its own rebranded derivative.
- Deleting `apps/tubetrace` and the `tubetrace` Cloudflare project, which was the other live option
  in `docs/plans/tubetrace-single-source/slice-02-decide-the-source.md`.
- Treating the embed's 8685 lines as hand-written code for review purposes. Note what the plugin
  does **not** say here. In `hexagram/skills/clean-code/SKILL.md` the only `Exceptions:` list is
  `SKILL.md:53-55`, under `## Function size`, and generated code is one of its two entries;
  `## File size` (`SKILL.md:57-66`) carries no exception at all. Generated status therefore excuses
  the function bodies from the 80/200-line limits and nothing else — there is no file-size exception
  to invoke. None is needed either: measured on this branch, the largest file under `native/` is 728
  lines (`components/ui/sidebar.tsx`) against a 1500-line hard limit, and only 2 of the 78 pass the
  500-line soft limit.

**What is deliberately still open.** `pnpm build` runs `sync:tubetrace`, which Vite-builds
`apps/tubetrace` and writes `apps/web/public/tubetrace-app/`. Nothing consumes it: a
`git grep -n` over `apps/web/src` for `tubetrace-app`, `embed.js` and `embed.css` returns nothing
for all three. But it ships **reachable and unreferenced**, not unreachable.
`apps/web/public/_redirects:6-12` is seven exact paths with no wildcard — `/tubetrace-app/`,
`/index.html`, `/privacy`, `/privacy.html`, `/terms`, `/terms.html`, `/sitemap.xml` — and those are
the standalone-shell files `scripts/prepare-tubetrace-embed.mjs:51-70` already deletes. What the
script keeps on purpose — `embed.js`, `embed.css` and `assets/*`, under the comment at
`prepare-tubetrace-embed.mjs:50`, *"Only the embed payload is worth keeping"* — is redirected by
nothing and is publicly fetchable, covered only by `X-Robots-Tag: noindex, follow` at
`apps/web/public/_headers:16`. The step therefore publishes a bundle no page loads. Whether it is
dropped is a build- and deploy-configuration change, and this record does not make it — it is the
remaining question in slice 2 of the plan.

### 2026-09-03 — The `hexagram` plugin outranks this repo's own instruction files

**Context.** `docs/pitches/app-catalog-size.md` documented a collision with no resolution. The
`clean-code` skill (`SKILL.md:60`) reads *"Hard limit: 1500 lines. Block PRs that create files this
large"*, `apps/web/src/data/apps.ts` is 9088 lines — six times that limit and ten times the next
largest file in the repo — and `CLAUDE.md:36` told every agent to keep all shared app metadata in
that one file (line 36 as the pitch cited it; the reworded bullet is now `CLAUDE.md:42`, and the
precedence paragraph this decision added is `CLAUDE.md:19`). Both instructions were live and
obeyed. And the size limit is unconditional: `## File size` (`SKILL.md:57-66`) lists no exception,
and the skill's only `Exceptions:` list (`SKILL.md:53-55`) sits under `## Function size`, so neither
of its two entries — many-armed `match`/`switch` arms, and generated code — reaches a file-size
limit at all. `apps.ts` would not have qualified anyway: it is a hand-maintained catalog.

**Decision.** The owner ruled that the plugin chooses — everything follows the `hexagram` skills.
So `clean-code`'s 1500-line hard limit binds `apps.ts` with no exception, the centralization rule
cedes, and `CLAUDE.md` has been reworded to **defer**: it now states the requirement it actually
cares about — one import surface for app metadata — and leaves file size to the skill, instead of
naming a single file as the permanent home. The precedence itself is written into `CLAUDE.md` so the
next collision resolves without asking.

**What this rules out.**

- Granting `apps.ts` a named size exception, which was the other branch slice 1 of
  `docs/plans/app-catalog-size/` was written to allow.
- Any rule in `CLAUDE.md`, `AGENTS.md` or `.claude/` that restates, narrows or overrides a plugin
  skill. Where the two collide the plugin wins.
- Reading "centralized" as "one file". Centralization survives as a single import surface; the
  layout behind it is free.

**What it does not settle.** Which layout `apps.ts` becomes — one module per tool behind a barrel, a
split by category, `seoClusterApps` (lines 8335–9087) lifted out on its own, or Astro content
collections — and what the eight current importers under `apps/web/src` import instead. That is now
ordinary engineering under a binding limit rather than a rule conflict, and it is the remaining work
in `docs/plans/app-catalog-size/slice-01-settle-the-rule.md`. Until it lands, `apps.ts` is still the
single file and the `.claude/` quick-reference docs that say so are still describing the truth.
