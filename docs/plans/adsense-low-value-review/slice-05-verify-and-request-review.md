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

Measured on 2026-10-20 and kept as it was read that day. The sitemap still had 47 URLs then. What
changed since is in the next section.

**Index state, URL Inspection API over the 47 sitemap URLs** (`sitestats inspect`), against the
2026-10-18 snapshot in `url-inspection-2026-10-18.json`:

| coverage | 2026-10-18 | 2026-10-20 |
|---|---|---|
| Submitted and indexed | 14 | **20** |
| Discovered - currently not indexed | 22 | 19 |
| Crawled - currently not indexed | 7 | 6 |
| URL is unknown to Google | 4 | 2 |

The six pages that went in are six of the ten requested on 2026-10-18: About, Contact, Privacy and
three guides. Still out: the other 4 guides, left to the queue rather than asked again, and the 23
tool pages, none of which was among those ten.

**Search Console, 28 days to 2026-10-18:** 0 clicks, 93 impressions (+40.9% on the 28 days before),
average position 5.0. The data stops on the deploy day, so none of it measures the site after the
fixes.

**Indexing requests:** `/apps/ai-image-checker/` confirmed ("Indexação solicitada", indexing
requested). The next one, `/apps/exif-viewer/`, came back "A cota foi excedida" (quota exceeded): the
property's daily quota ran out after a single request. The rest went to a daily scheduled task in the
owner's Claude app, `smallwebapps-pedir-indexacao`, which requests pages until the quota runs out. It
never requests the AdSense review and never touches the repo.

## Progress 2026-12-12

**The index requests above are over as a task of this slice.** The 2026-11-15 decision narrowed the
index to 20 URLs (`docs/plans/organic-traffic/`, slice 4), so most of the 23 tool pages on the list
are now `noindex` or merged on purpose. That plan owns what is left to index.

**Production, measured again on 2026-12-12:**

| check | result |
|---|---|
| sitemap | 20 URLs, all 200, 0 with `noindex` |
| `scan:links https://smallwebapps.com` | 5 tools linked, **0** links to unlisted tools or guides, 0 broken, 0 stale headings, 0 tool-page problems; exit 0 |
| retired URLs | **30/30** answer one 301 to their target: the 24 variant rules plus the 6 from the 2026-11-15 merges |
| home page title | "Private PDF, Image and YouTube Tools That Never Upload Files", as approved |

**Owner's list:**

1. Indexing requests: superseded, as above.
2. Cloudflare `tubetrace` project: **done**. `tubetrace.pages.dev` no longer resolves, and its failing
   check is gone from every PR since #22 (2026-11-15). AdSense may still list it as a separate site.
3. Request review: **waiting**. The last recorded reading is 0 clicks in the 28 days to 2026-11-13.
   "Real clicks" gets a number from the gate in `docs/plans/organic-traffic/slice-07-gate.md`: index
   state on 2026-12-13, clicks and impressions for 2026-11-29 to 2026-12-27, read on 2026-12-30 or
   later.
4. European regulations message and ad slot IDs: after approval, unchanged.

The slice stays open on item 3 alone.
