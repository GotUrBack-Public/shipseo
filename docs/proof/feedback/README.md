# Proof: the December 2026 feedback changes

Everything people asked for after launch is listed on [You asked, we built](https://nate-dawg-519.github.io/shipseo/requests/). This page is the evidence that the second round works: findings grouped by cause, the new `robots.noindex-conflict` check, and ranking by Search Console traffic.

Three layers: automated tests, a local before and after run, and runs against real live sites.

## 1. Automated tests

[`tests/feedback.test.ts`](../../../tests/feedback.test.ts), run on Node 22, 24 and 26 on every change:

- `robots.noindex-conflict` fires when the meta tag says `index, follow` and the X-Robots-Tag header says `noindex` (high when the sitemap lists the page, medium when it does not), and when a googlebot meta tag overrides an `all` robots tag.
- It stays quiet when the signals agree, when only one source says anything, and when the other source says something unrelated (`noarchive`).
- It flags `Noindex:` lines in robots.txt.
- Noindex now also comes from the googlebot meta tag and from `X-Robots-Tag: none`.
- Every check lands in one of the four cause groups, and checks added later fall back by prefix.
- The report opens with **By cause**, blockers first, before *Ship today*.
- Impact: clicks and impressions are summed over the pages a check touches; a robots.txt finding gets the whole site's traffic; equally serious checks on busier pages come first.

## 2. Local before and after

A small plumbing-business site served on this machine, with one problem planted in each group and a Search Console export alongside. Reproduce it with:

```sh
npx tsx scripts/proof-feedback.ts
```

What was planted, and what the fix was:

| Problem | Group | Fix |
|---|---|---|
| `/services/` has `<meta name="robots" content="index, follow">` but the host adds `X-Robots-Tag: noindex` (left over from staging) | Stops indexing | Remove the header |
| robots.txt has `Noindex: /quote/` | Stops indexing | Remove the line |
| `/about/` links to `/old-prices/`, which is gone | Stops indexing | Link to `/services/` |
| Sitemap lastmod `2026-12-01T09:00:00`, a time with no time zone | Mixed signals | `2026-12-01T09:00:00+00:00` |
| `/contact/` has no meta description | How you show up | Add one |
| Home page image has no width and height | Housekeeping | Add them |

Results ([before](local/before-report.md), [after](local/after-report.md), [to-do list](local/before-fixes.md), [diff](local/diff.json)):

- Before: 13 findings. The report's By cause section put the three indexing blockers first, and the new check caught both the header conflict and the robots.txt line.
- After: **7 of 8 planted problems fixed.** The eighth, `http.not-200` on `/old-prices/`, is listed as *not re-checked*: once nothing links to the page, the after-crawl never fetches it, so ShipSEO does not claim it.
- One new finding, and it is the right one: `schema.page-missing` on `/services/`. While the page was noindexed, ShipSEO skipped it; once it became indexable, the page-level checks applied to it for the first time.
- 5 findings left untouched on purpose (no llms.txt, no Organization schema, no structured data on two pages, a low click-through hint from Search Console), to show the after report still reports what was not fixed.

The before report also shows the impact column at work: `links.broken-internal` touches `/about/` (22 clicks, 1,300 impressions), `sitemap.lastmod-format` is site-wide (the whole site's 496 clicks), and the wrongly noindexed `/services/` has no Search Console traffic at all, which is exactly why severity stays ahead of traffic in the ordering.

## 3. Live sites

Run on 20 December 2026 at 13:56 UTC from a Mac, with the 1.1.0 build (58 checks), because the cloud machine that builds ShipSEO cannot reach live sites. Read-only crawls, 150 pages at most each, no Search Console data. Reports and to-do lists are in [live/](live/).

| Site | Pages | Findings | By cause (checks per group) | First group |
|---|---:|---:|---|---|
| [GOV.UK](live/govuk/report.md) | 150 of 407,061 in the sitemap | 400 | 2 / 5 / 6 / 4 | `http.not-200` (1 page), `html.thin-server-html` (12 pages) |
| [11ty.dev](live/11ty/report.md) | 150 | 461 | 2 / 7 / 9 / 3 | `links.broken-internal` (1 page), `html.thin-server-html` (2 pages) |
| [blinkedpuzzles.com](live/blinked/report.md) | 125 | 145, all low | 1 / 1 / 1 / 2 | `html.thin-server-html` (template: /daily/, 18 of 18 pages) |
| [futuretechnologyhq.com](live/ft/report.md) | 150 | 1 | 1 / 0 / 0 / 0 | `html.thin-server-html` (1 page) |
| [ShipSEO's own site](live/shipseo/report.md) | 4 | 3 | 0 / 1 / 1 / 1 | nothing stops indexing |

Groups: stops indexing / mixed signals / how you show up / housekeeping.

What this shows:

- **The first group really is short.** Across 579 pages and 1,010 findings, the "stops pages being found or indexed" group never held more than two checks. That is the point the r/TechSEO comment made, now measured.
- **GOV.UK's tribunal noindex lands in the right place.** The 24 employment tribunal decision pages are noindexed on purpose and listed in the sitemap. After the first round of feedback we agreed the noindex is intended and the sitemap is the bug. The report now puts `robots.noindex-in-sitemap` under *Mixed or wrong signals*, not under *Stops indexing*, which is exactly that reading.
- **`robots.noindex-conflict` stayed quiet on all five sites, and that is correct.** We checked the headers by hand: none of the GOV.UK tribunal pages sends an `X-Robots-Tag` header, and the decision pages carry a single `noindex, nofollow` meta tag. There is no conflict to find. The check firing is proven by the tests and the local run above; a live site with a real conflict will be added here when one turns up.
- **No crashes, no off-site requests**, same as the 20-site run.

One note on the run: a second GOV.UK crawl was started from `/employment-tribunal-decisions`, but ShipSEO samples the whole sitemap from the site root, so it crawled almost the same 150 pages as the first and is [kept for the record](live/govuk-tribunals/report.md) rather than counted twice. ShipSEO has no "this section only" option yet; that is noted as a follow-up. The two GOV.UK `before.json` files (51 MB each) were left out; re-running the command rebuilds them.

## 4. Third round (20 December, evening)

- **Which signal wins.** The same local run now reads: "The X-Robots-Tag header wins, because Google follows the stricter signal, so this page is not indexed, although the sitemap lists it." ([before report](local/before-report.md))
- **Protect versus untapped.** In the same report, `robots.noindex-in-sitemap` shows "untapped: no search traffic yet on 1 page" and the report adds an **Untapped potential** line: the wrongly noindexed `/services/` earns nothing *because* of the problem. `/old-prices/` is not counted as untapped, because a dead page has nothing to unlock.
- **Live check in PRs** and **spread-out metadata** are changes to the agent skills, so the proof is the text itself, checked by tests: the PR template must carry the five-column live check table with a `curl` against the public URL (never localhost), and the framework guide must cover `generateMetadata`, `useHead`, `useSeoMeta`, `app.head` and `titleTemplate`.
