# Small Web Apps repository instructions

This is the canonical instruction file for every coding agent working in this repository. `AGENTS.md` redirects here; do not create a separate `CODEX.md` instruction file.

## Where the house rules come from

Code style, file and function size, naming, testing and commit format come from the `hexagram`
plugin's skills (`clean-code`, `naming`, `git` and the rest), not from this repo. This file describes
the repo itself: product, routes, data shapes, deployment. **Where the two collide, the skill wins.**

There is deliberately no `.claude/rules/` directory: a copied rule goes stale when the plugin changes.
If no `hexagram` skill is listed in your session, the plugin is not installed on that machine. Follow
the surrounding code and say so in your report rather than guessing at a rule.

## Product

Small Web Apps is a single-domain hub of free browser-based utilities at `https://smallwebapps.com`.
It is optimized for, in order:

1. indexable, useful content;
2. AdSense-friendly information architecture;
3. fast browser-first tools;
4. simple Cloudflare deployment.

Most tools are served but kept out of the index and out of navigation, on purpose. New tools are open since
2026-12-24, by the owner's decision, and come out in waves, one a week at most: each one has a job of its own. The list,
in order, and what stops a wave are in `docs/plans/new-tools/README.md`. A size or a format of a tool that exists is
still not a page of its own.

Why things are the way they are: `docs/architecture/ARCHITECTURE.md` (`## Decisions`, newest first).
Open work: `docs/plans/`. Defects that came back, to read before planning: `docs/defeitos.md`.

## Architecture

- `apps/web` is the Astro site and the product. Astro owns routing, SEO pages, metadata and static
  content; React islands own interactive tool surfaces only.
- `packages/data/src` holds the shared product types (`AppDefinition`).
- `apps/web/src/data/apps.ts` is the single import surface for tool metadata, so tools cannot each
  invent their own shape. It is far over the `clean-code` size limit. A new tool goes in a
  file of its own, `data/catalog/{slug}.ts`; moving the old ones there is decided and pending in
  `docs/plans/app-catalog-size/slice-02-move-the-catalog.md`.
- `apps/web/src/data/indexing.ts` decides which tools are indexed, and the sitemap, navigation and ad
  loader all follow it. A tool is linked from navigation, related blocks and guides if and only if it
  is indexable, so anything that links or counts tools reads `listed.ts`, not `apps.ts`.
- Guides have metadata in `apps/web/src/data/guides.ts` (`indexable: false` unlists one) and body text
  in `apps/web/src/data/guide-content/{slug}.ts`, drawn by `apps/web/src/pages/guides/[slug].astro`.
  A guide's picture is a branch in `components/guides/GuideCover.astro`. A listed guide also needs an entry in `GUIDE_NAV` in
  `listed.ts`, and `modifiedDate` is the date of the last real edit, because the sitemap publishes it.
- Tool pages are data-driven through `apps/web/src/pages/apps/[slug].astro` and `ToolLayout.astro`.
  Tool implementations live in `apps/web/src/tools/{slug}`.
- The canonical URL of a tool is `/apps/{slug}/`. Write internal links with the trailing slash;
  without it every click costs a 301. A removed page gets 301s in `apps/web/public/_redirects`, one
  line with the slash and one without.
- TubeTrace is a tool like any other, in `apps/web/src/tools/tubetrace/`. What the site serves is
  `YouTubeWatchHistoryAnalyzerApp.tsx` with the readers and counters beside it and the screens in
  `report/`. `sample.ts` is the example, a made-up viewer of real videos, stamped in UTC so server and
  browser agree. The videos are in `sample-videos.ts`; `pnpm --dir apps/web run check:example` asks
  YouTube whether each still exists under that title and channel, and whether its channel's picture
  still answers. The rewind posters in `report/rewind/` are SVG, the same drawing on the page and in the
  saved PNG, so text in them is fitted by `svg-text.ts` and nothing in them may load from outside. The pictures
  are YouTube's own, never copied here: `covers.ts` asks for them in a report, by itself in the example
  and only after the visitor's button for a file of theirs, and `report/reel/`, the example that runs at
  the top of the tool's page, only once the cookie banner was accepted, with our drawings until then. No other page asks YouTube for anything. Nothing
  reaches the files under `tubetrace/native/`; whether they get deleted or finished is an open owner
  question, so do not treat `native/` as the tool.
- The logo is an ant carrying a file, drawn in `apps/web/src/lib/logo.ts`, with a drawing of its own for
  16 pixels. After changing it, run `pnpm --dir apps/web run make:icons` and commit the icon files. On a
  page it is `components/site/Ant.tsx`, and what it does is a `data-ant` on an element around it
  (`styles/ant.css`). It goes where it has a job, listed in the architecture record, not on every page.
- A tool that has somebody mark a picture or a page uses `components/tools/boxes/`: boxes in shares of the
  page, moved with a mouse, a finger or the arrow keys.
- A tool that takes a file calls `useTrip` (`components/tools/trip/`): `start`, `goTo` with the real share
  of the work, `arrive`, and `rest` together with the result, or `giveBack` with a message that says why.
  The parts of the result carry `data-result`, and `useLanding` brings them out of the anthill.
- The home page hands a dropped file to a tool through `lib/handoff.ts`; a tool that takes files reads
  it with `useHandedFile`. `OPENS` in `lib/file-kind.ts` is the one list of which tool opens which file.
- `clone/` is an unmaintained snapshot outside the pnpm workspace, not part of the site.
- `apps/botschannel` is not part of this repository's scope. Do not recreate, build, deploy, commit, or modify it unless the user explicitly changes scope.

## Tool page contract

Every `/apps/{slug}/` page must remain useful if JavaScript fails. Include:

- one clear H1 or equivalent visible tool title;
- original descriptive content from metadata/content sections;
- visible privacy and trust copy;
- limitations or disclaimers where relevant;
- FAQ content matching any FAQ structured data;
- related internal links, to listed pages only.

Do not ship thin pages containing only a widget. Do not pad them either: text stays when it helps somebody
use the tool, tells them where it stops, or answers something they would ask. Lists of use cases, how the
engine works inside, and the same fact in two sections were cut on 2026-12-24.

## Adding or changing tools

Read `docs/adding-a-tool.md` first. It lists every file a tool touches, in order: the island, the ant, the
colour, the text and its structured data, the index and the checks.

- Status, implementation, FAQ, features, content and SEO metadata have to agree with what the tool does.
- A slug missing from `ALL_SLUGS` in `ToolMount.astro` renders "Tool coming soon" under the tool.
- A new slug is indexable by default: add it to `COMMODITY`, or place it in `TOOL_NAV_ORDER`.
- A tool's tile is the size of every other one: no tool is featured on the home page.

Do not add size or format variants of an existing tool as separate pages. The 12 that existed were
doorway pages and were retired behind 301s.

## Design and performance

- Use existing CSS variables and global styles before adding one-off visual systems.
- The React tools are written against Tailwind's light palette. A light-surface class needs a matching
  rule in the `[data-theme="dark"]` block of `apps/web/src/styles/global.css`, in the same change;
  without one it renders its light value on a near-black page and nothing complains except
  `dark-mode-validator.sh`.
- A tool arranges its working area by naming a `layout` in its metadata (`stack`, `split`,
  `split-rail`, `intake`, `intake-split`; see `AppLayout` in `packages/data/src`), not by inventing a
  wrapper in JSX. The shell owns the stage. `custom` is the escape hatch and no tool uses it: write
  down why the others did not fit.
- Prefer static HTML and CSS for page structure; hydrate only the interactive tool surface.
- Import heavy libraries (PDF, image, QR, barcode, chart, compression) dynamically on the user action
  that needs them, not at page load.

## SEO and content

- English-first for v1, without blocking future localization.
- Keep canonical URLs aligned with sitemap URLs.
- Maintain `robots.txt`, sitemap output, and a real noindex 404 page.
- Add explicit title and description metadata to indexable pages.
- Preserve valid structured data when visible content supports it.
- Keep internal links between home, app pages, guides, Privacy, Terms, and Contact.
- Use precise, non-hyped language. Do not invent tool counts, categories, capabilities, or availability.
- Probabilistic tools such as image-origin inspection require clear limitations.

## Monetization and trust

- Keep Privacy, Terms, Contact, cookie consent, and AdSense integration live.
- Do not place ads inside the core tool workflow.
- Avoid deceptive download buttons, exaggerated claims, or unfinished featured tools.
- If a workflow is local-only, distinguish local file selection from server upload.

## Validation

CI runs the first five on every pull request. Run what the change can affect, in this order, since the
last three read `apps/web/dist`:

```bash
pnpm check                                          # astro check (types)
pnpm --dir apps/web test --run                      # vitest; without --run it stays in watch mode
pnpm build                                          # writes apps/web/dist
pnpm --dir apps/web run scan:links                  # no link to an unlisted or broken page
pnpm --dir apps/web run link:graph                  # no orphans; the YouTube cluster stays linked
bash .claude/skills/seo-adsense-validator.sh        # consent before ads, CSP, metadata, robots, sitemap
```

When a tool's classes change, also run `bash .claude/skills/dark-mode-validator.sh`, which needs no
build. Neither validator runs in CI.

Before committing, run `git diff --check`, and verify that only the requested workspaces changed and
that no generated secrets or local environment files are staged.

## Deployment

- Cloudflare Pages project: `smallwebapps`
- Production domain: `https://smallwebapps.com`
- Build command: `pnpm build`
- Output directory: `apps/web/dist`

Cloudflare Pages builds every push, and `main` is the production branch, so merging or pushing to
`main` publishes the site. `pnpm deploy:cloudflare` publishes from the local machine.

Deploy only when explicitly requested. Do not deploy another workspace as part of a Small Web Apps task.

## Commit hook

`.githooks/commit-msg` strips AI attribution trailers from commit messages. `pnpm install` wires it
through the root `prepare` script, unless `core.hooksPath` is already set. Before the first install in
a fresh clone, run `git config core.hooksPath .githooks`.
