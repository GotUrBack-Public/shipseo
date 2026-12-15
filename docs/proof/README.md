# Proof runs

Real sites, real fixes, the loop run end to end. Each folder holds the baseline (`before.json`), what was attempted, and the after-diff once the loop has run.

## 1. futuretechnologyhq.com (custom static build, 600 pages)

Run on 25 October 2026, by the site's owner, on 0.1.1 with the port fix.

- Before: 79 findings. 16 pages with broken internal links, traced to 61 dead links, 17 wrong path prefixes and 333 leaked `@TrackLink` suffixes in the article sources.
- Fix: four lines in `build.py`.
- After: 64 findings, `links.broken-internal` 16 to 0, no `@TrackLink` left, one borderline threshold flip.
- Re-crawled with 0.2.0 on 25 October after deploy: 0 broken links, 0 redirected internal links.

## 2. 11ty.dev (Eleventy, 229 pages): fix verified locally, PR not yet opened

**Current result: [`11ty/2026-12-11/SUMMARY.md`](11ty/2026-12-11/SUMMARY.md).** Fresh live baseline on 11 December 2026; the patch fixes 239 of 243 `canonical.missing` findings across a 250-page crawl, and the 4 left are HTML fragments. The October material below is kept for history.

The Eleventy documentation site sets `og:url` on every page but has no `rel="canonical"` anywhere. Still true on 11 December 2026: a fresh crawl found `canonical.missing` on 120 of 120 sampled pages (243 of 247 indexable pages in a 250-page crawl).

- `before.json`: baseline of the live site, 27 October 2026, 120 pages sampled.
- `canonical.patch`: the fix, two lines in `src/_includes/layouts/base.njk`, reusing the site's own `productionUrl` filter that already builds `og:url`. Applies cleanly to 11ty-website at b1ff53d (7 December 2026).
- `attempted.json`: the 119 finding keys the patch addresses.
- `after.json` and `diff.md`: re-check of the patched local build, 11 December 2026.

Result: **117 of 119 fixed.** The two left are `/imports/facepile.html` and `/imports/supporters.html`, HTML fragments that other pages embed. They have no `<head>`, so a canonical cannot go there; the real issue is that the sitemap lists them as pages (`excludeFromSitemap: true` in `src/imports/imports.json` would drop them). That is a separate suggestion for the PR description, not part of the patch.

The five "new" rows in `diff.md` are artefacts of serving `_site` with a plain static server: `/docs/sites/` is a redirect to speedlify.dev in production (Vercel config) and a stub page locally. Not regressions.

Building the site offline needed two local stubs that are not part of the patch (the build fetches Kickstarter stats and Open Graph screenshots from 11ty's own services). To reproduce on a machine with normal network:

```bash
git clone --depth 1 https://github.com/11ty/11ty-website.git && cd 11ty-website
git apply path/to/canonical.patch
npm ci --ignore-scripts && npx @11ty/eleventy --quiet
npx -y serve _site -l 3100 &
shipseo recheck https://www.11ty.dev --base http://localhost:3100 --from path/to/before.json --out shipseo
shipseo diff path/to/before.json shipseo/after.json --attempted path/to/attempted.json
```

The diff is the body of [11ty/docs#2424](https://github.com/11ty/docs/pull/2424), opened on 15 December 2026.

## 3. wordpress.org (WordPress, report only)

WordPress sites keep titles and metadata in the database, so ShipSEO reports and hands over recipes rather than editing a repo. Crawled 150 pages on 25 October 2026: 88 findings, none critical; the notable ones were duplicate descriptions across localised pages and images without dimensions. Report-only mode is the expected outcome here, not a shortfall.

## 4. Twenty public sites, 150 pages each

A stress test of the crawler rather than a fix run: 3,000 pages, 17,983 link checks, no crashes, and four crawler bugs found and fixed before release. The per-site table, what stood out, and what the crawler got wrong first are in [`20-sites.md`](20-sites.md); three untouched reports are in [`20-sites/`](20-sites/).

## What counts as proof

A run only goes in this folder when the finding was confirmed by hand, the fix is in the site's own conventions, and (for Fix mode) the re-check shows the finding gone with nothing new. A report is evidence that the crawler works; a merged pull request is evidence that the tool does what it says.
