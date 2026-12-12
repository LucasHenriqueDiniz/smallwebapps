---
status: doing
kanban:
---

# Slice 5 — Verify in production, then request the review

## Delivers

The AdSense review requested against a site where slices 1–4 are measured live, plus the owner-only
actions that no commit can do.

Agent, against production after the deploy of slices 1–4:

- 24 of 24 retired variant URLs answer one 301 to their target;
- the slice-2 link scan prints 0 against `https://smallwebapps.com`;
- 28 of 28 indexable tool pages render one `<main>`;
- the sitemap still lists 47 URLs, since the variants were never in it, and all 47 answer 200;
- the home page title and H1 are the approved copy.

Owner, in this order:

1. Search Console: request indexing for the 7 unindexed guides and the 23 unindexed tool pages,
   within the daily quota. The list is in
   `docs/research/2026-10-18-adsense-low-value-review/url-inspection-2026-10-18.json`.
2. Cloudflare: delete the orphaned `tubetrace` Pages project, which also ends the failing check on
   every PR, or point `tubetrace.pages.dev` at `/apps/tubetrace/`.
3. AdSense → Sites → smallwebapps.com → **Request review**, *once Search Console shows real clicks*
   (amended 2026-10-18; see below). Do not remove and re-add the site; Google says that delays the
   review.
4. After approval, not before: Privacy & messaging → European regulations message, and the ad slot
   IDs.

## Needs

Slices 1–4 merged and deployed. The headline approved (slice 3).

## Tests

The production measurements above. Each one is a number, recorded in this file when the slice closes.

## Done when

The AdSense Sites page shows smallwebapps.com as **Getting ready** — review in progress — and the
five production measurements are recorded below with their values.

The slice closes. The epic does not: it closes on **Ready** or on a second *Needs attention*, and
either one is a postmortem.

## If stuck

If Request review is not offered — for example because the site is already in review — record the
status shown and wait. Do not remove the site.

## Progress 2026-10-18

**Production, measured after merge `4cca16b` deployed. It took about 180 s from merge to the new
title being served:**

| check | result |
|---|---|
| `scan:links https://smallwebapps.com` | 47 sitemap pages, 28 tools linked, **0** links to unlisted tools, 0 stale headings, 0 tool-page problems; exit 0 |
| retired variant URLs | **24/24** answer one 301 to a target that answers 200 |
| sitemap | 47 URLs, all 200 |
| an unlisted tool, `/apps/json-formatter/` | 200, `noindex, follow`, still live |

The same scan against the branch preview (`4c1da088.smallwebapps.pages.dev`) gave the same numbers
before merge.

**Search Console:** indexing requested and confirmed ("Indexação solicitada") for 10 URLs: the 7
unindexed guides, About, Contact and Privacy. The 23 unindexed tool pages are still to do, a few a
day. Their list is in `url-inspection-2026-10-18.json`.

**AdSense: review not requested, by owner ruling.** The verdict panel, read just before clicking,
requires "interesse genuíno do usuário" (`fetches/adsense-site-detail-panel.md`), and the site had
0 clicks in 90 days. Request the review when Search Console shows real clicks. The panel gives no
number, so the owner judges from:

```bash
~/.claude/skills/site-stats/bin/sitestats summary --site smallwebapps --days 28
```

Still open: the Cloudflare `tubetrace` project, which is the owner's to delete. AdSense also lists
`tubetrace.pages.dev` as a separate site at "Conteúdo de baixo valor", with ads.txt "Não
encontrado".

## Progress 2026-10-20

**Index state, URL Inspection API over the 47 sitemap URLs** (`sitestats inspect`), against the
2026-10-18 snapshot in `url-inspection-2026-10-18.json`:

| coverage | 2026-10-18 | 2026-10-20 |
|---|---|---|
| Submitted and indexed | 14 | **20** |
| Discovered - currently not indexed | 22 | 19 |
| Crawled - currently not indexed | 7 | 6 |
| URL is unknown to Google | 4 | 2 |

Six pages went in without a request of their own. About, Contact and Privacy are among the 20. Still
out: 23 tool pages and 4 guides. The 4 guides were requested on 2026-10-18 and are left to the queue
rather than asked again.

**Search Console, 28 days to 2026-10-18:** 0 clicks, 93 impressions (+40.9% on the 28 days before),
average position 5.0. The data stops on the deploy day, so none of it measures the site after the
fixes yet. The review gate is unchanged: no clicks, no request.

**Indexing requests:** `/apps/ai-image-checker/` confirmed ("Indexação solicitada"). The next one,
`/apps/exif-viewer/`, came back "A cota foi excedida": the property's daily quota ran out after a
single request today, so the remaining 22 tool pages go one batch a day.

That is now a scheduled task in the owner's Claude app, `smallwebapps-pedir-indexacao`, daily at
12:30 local, driving the owner's Chrome. Each run inspects the sitemap, requests the unindexed
`/apps/` pages not asked in the last 14 days until the quota runs out, logs every result to
`~/.claude/scheduled-tasks/smallwebapps-pedir-indexacao/requests.tsv`, and reports 28-day clicks.
It never requests the AdSense review and never touches the repo.
