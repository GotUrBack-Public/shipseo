# Draft: pull request to 11ty/11ty-website

Opened as [11ty/docs#2424](https://github.com/11ty/docs/pull/2424) on 15 December 2026 (the 11ty-website repo has since been renamed 11ty/docs). The text sent had the table below filled in with a per-section summary.

## Title

Add rel="canonical" to the base layout

## Body

Every page on 11ty.dev sets `og:url`, but none sets `<link rel="canonical">`. Without one, search engines pick the canonical URL themselves, and the site is reachable with query strings and through the http and apex variants, so they have several candidates to choose from.

This adds one line to `src/_includes/layouts/base.njk`, next to `og:url`, using the same `productionUrl` filter, so the two always agree:

```njk
<link rel="canonical" href="{{ page.url | productionUrl }}">
```

**How it was checked.** I crawled the live site with [ShipSEO](https://github.com/nate-dawg-519/shipseo) (an open-source SEO checker I maintain), applied this change, built the site locally, and re-crawled the same URLs against the build. Production on 11 December: 243 of 243 indexable pages crawled had no canonical. With this change, 239 of them have a correct self-referencing one. I also built the site with and without the change and diffed the output: the only difference is the new tag.

**The four left** are the `/imports/*.html` files (`facepile`, `supporters`, `docs-facepile`, `logo-cloud`). They are fragments other pages embed, so they cannot carry a canonical, but `sitemap.xml` lists them as pages. If that is unintended, `"excludeFromSitemap": true` in `src/imports/imports.json` drops them. Left out of this PR so it stays a one-line change; happy to add it.

**Preview deploys:** `productionUrl` uses `VERCEL_BRANCH_URL` outside production, so on previews the canonical points at the preview URL, matching `og:url` today. If you would rather previews point at www.11ty.dev, `{{ config.origin }}{{ page.url }}` does that instead.

<details>
<summary>Before and after, from the re-crawl</summary>

(paste the "Fixed in this change" table from docs/proof/11ty/2026-12-11/diff-250.md here)

</details>
