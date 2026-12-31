---
status: todo
kanban:
---

# Slice 7 — Gate: Google's numbers decide what comes next

## Delivers

A dated decision in `docs/architecture/ARCHITECTURE.md`, written from Google's numbers for the
**8 cluster URLs**: `/apps/tubetrace/`, the recap guide (slice 3), and the six YouTube guides kept
in slice 4.

**Clock.** Day 0 is the date slice 3 deploys, written in slice 3. Day 28 is the index reading. Day 42
is the impressions reading, over days 14–42, so that the first two weeks of crawling do not count
against the pages.

| reading | command | bar |
|---|---|---|
| day 28 | `sitestats inspect smallwebapps <8 URLs>` | ≥ 7 of 8 "Submitted and indexed" |
| day 42 | `sitestats gsc smallwebapps --dim page --start <day 14> --end <day 42>`, summed over the 8 URLs | impressions and clicks, below |

**Baseline, 2026-11-15:** 4 of 7 existing cluster URLs indexed (`tubetrace`, `pause-delete`,
`what-reveals`, `json-vs-html`). The best 28 days so far were about 90 impressions
(`/apps/tubetrace/`, 2026-09-07..10-04). Clicks in the site's whole history: 1.

| day 42 result | decision |
|---|---|
| ≥ 150 impressions **and** ≥ 5 clicks | **build on it**: the next Takeout question in `docs/IDEAS.md`, one page at a time, same gate |
| 30–149 impressions, or fewer than 5 clicks | **hold**: no new pages; re-read at day 70 |
| < 30 impressions | **stop adding pages**. Google is not showing the cluster at all, which points to a site-level judgement. The decision records that, and what would reopen it |

Also in the decision:
- `sitestats gsc smallwebapps --dim page,query` for the same window, split into recap queries
  (containing "recap" or "wrapped") and the rest. A December spike must not pass for steady demand.
- **The click count that will trigger the AdSense review.** PR #19 left it as "real clicks", with no
  number. The gate proposes one, from what the 42 days actually show, and the owner sets it.
- The two hosts from slice 1 in Search Console's crawl stats: `www` showing 301s, not DNS errors.

## Needs

Slices 3, 4 and 6 deployed and their dates written down. All three are:
- slice 3 shipped on 2026-11-15;
- slice 4 shipped on 2026-11-15;
- slice 6 shipped on 2026-11-15 and was reworked on 2026-11-17.

**Calendar** (day 0 = 2026-11-15, the recap guide's ship date):

| day | date | reading |
|---|---|---|
| 14 | 2026-11-29 | start of the impressions window |
| 28 | 2026-12-13 | index state of the 8 URLs |
| 42 | 2026-12-27 | end of the window; read on 2026-12-30 or later, for Search Console's lag |
| 70 | 2027-01-24 | second reading, only if day 42 selects "hold" |

**Closed on 2026-12-24, by the owner's decision.** He chose to publish the new look (PR #75) without
waiting for day 42. The last whole day of the old site is **2026-12-23**, so the window that can still be
read is 2026-11-29 to 2026-12-23, 25 days of the 29 planned. Search Console settles it from 2026-12-26 on.
Later days mix two sites and answer nothing about these pages. A reading of this window can fill in the
decision below; day 70 no longer applies, and a new measurement starts from a new day 0.

**No task runs on 2026-12-30.** `smallwebapps-gate-day42` was a one-time task in the owner's Claude app,
and it was removed on 2026-12-20 in a cleanup of old tasks. To measure again, pick a day 0 with no other
change planned, write its dates in the table above, and schedule two one-time tasks: one for day 28, one for
three days after day 42. Each runs the command of its row and opens a docs PR without merging it.

**Reading of 2026-11-17** (day 2, URL Inspection at 12:34Z): **5 of 8** indexed. These are
`tubetrace`, `youtube-recap-past-years` (new, crawled 2026-11-16), `json-vs-html`, `what-reveals` and
`pause-delete`. The three out of the index:
- `how-to-export` is "Crawled - currently not indexed", last crawl 2026-10-19, before both rewrites;
- `json-format` and `counts-differ` are "Discovered - currently not indexed".

## Tests

None: this slice reads, it does not change code.

## Done when

The decision is merged with the owner's approval and contains: the 8 URLs with their coverage state at
day 28 (N of 8), the day-14–42 impressions and clicks per URL and in total, the recap/non-recap split,
the row of the table above that the totals select, and the AdSense click number.

⚠️ **Owner**: approve the decision. A scheduled task can produce the readings and open the docs PR
(as calculebrasil's `pilot-gate-day28/day42` do). It does not merge.

## If stuck

If Search Console data for the window is still moving (the 2-day lag), read again three days later.
Do not move the window.

## Day 28 — 2026-12-13

**Reading** (URL Inspection, run around 12:00Z by the scheduled task `smallwebapps-gate-day28`). Raw
outputs: `docs/research/2026-11-15-organic-traffic/measurements/url-inspection-cluster-2026-12-13.txt`
(the 8 cluster URLs) and `url-inspection-sitemap-2026-12-13.json` (all 20 URLs of `sitemap-0.xml`).

**Indexed: 6 of 8. Bar: at least 7 of 8. The bar is not met.**

| URL | coverage state | last crawl |
|---|---|---|
| `/apps/tubetrace/` | Submitted and indexed | 2026-11-24 |
| `/guides/youtube-recap-past-years/` | Submitted and indexed | 2026-12-02 |
| `/guides/how-to-export-youtube-watch-history/` | Submitted and indexed | 2026-12-12 |
| `/guides/youtube-watch-history-json-format/` | Discovered - currently not indexed | never |
| `/guides/youtube-takeout-json-vs-html/` | Submitted and indexed | 2026-10-20 |
| `/guides/why-youtube-watch-counts-differ/` | Discovered - currently not indexed | never |
| `/guides/what-your-youtube-history-reveals/` | Submitted and indexed | 2026-10-21 |
| `/guides/pause-delete-youtube-history/` | Submitted and indexed | 2026-09-12 |

Against day 2 (2026-11-17, 5 of 8): `how-to-export` moved from "Crawled - currently not indexed" to
indexed after a crawl on 2026-12-12. `json-format` and `counts-differ` are where they were: discovered,
never crawled.

**Sitemap-wide** (20 URLs, inspected minutes after the cluster run):

| coverage state | URLs |
|---|---|
| Submitted and indexed | 16 |
| Discovered - currently not indexed | 2 (`/apps/pdf-ocr/`, `/apps/searchable-pdf/`) |
| URL is unknown to Google | 2 (`/guides/youtube-watch-history-json-format/`, `/guides/why-youtube-watch-counts-differ/`) |

The same two cluster URLs read "Discovered - currently not indexed" in the cluster run and "URL is
unknown to Google" in the sitemap run a few minutes later. Both raw outputs are kept as returned; either
way, neither page has been crawled.

No decision is written here: that is day 42's reading (read on or after 2026-12-30).
