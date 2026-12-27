# ShipSEO specification (v0.1)

## Positioning

Every SEO tool produces a report. ShipSEO produces a pull request.

It crawls a site, runs deterministic checks, locates the source of each problem in the repository, applies the fix, rebuilds, re-crawls, and opens a PR whose body is a before/after table with the evidence. Nothing is "recommended". Everything is either shipped or explicitly deferred with a reason.

Three rules that make it different from an audit tool:

1. **Every finding carries a fix recipe and a verification test.** A check that cannot say how to fix it and how to prove the fix worked does not ship.
2. **Fixes are verified, not assumed.** The PR is only opened after the site is rebuilt and re-crawled locally and the finding no longer fires.
3. **Metadata, not prose.** v0.1 only changes titles, descriptions, canonicals, robots directives, structured data, sitemaps, redirects, alt text and AI crawler access. It never rewrites body copy without being asked.

## Scope of v0.1: one site, one PR

Input: a live URL and a local checkout of the site's repository.

Output: one branch, one PR, one `shipseo/` folder in the repo containing `before.json`, `after.json` and `report.md`.

Out of scope for v0.1: content writing, keyword research, backlinks, rank tracking, scheduled runs, Lighthouse, screenshots. These are later releases, not later this week.

## Components

| Part | What it is | Runtime |
|---|---|---|
| `shipseo` CLI | Crawler and checks, writes findings JSON and Markdown | Node 22+, TypeScript, no browser |
| `skills/shipseo` | Router skill: `/shipseo <url>` runs the full loop | Claude Code, Cursor, Codex, any SKILL.md reader |
| `skills/shipseo-audit` | Run the crawl, read findings, decide what to fix this run | same |
| `skills/shipseo-fix` | Locate source per framework, apply the recipe | same |
| `skills/shipseo-verify` | Rebuild, serve, re-crawl, diff, write PR body | same |
| `agents/shipseo-fixer` | Subagent that owns one batch of fixes end to end | Claude Code only |

The CLI is deliberately dumb. It finds facts. The agent does the judgement: which fixes are safe, where the source lives, what the title should say.

## The loop

```
crawl live site ──> before.json
       │
       ▼
pick fixable findings (safe, in scope, source located)
       │
       ▼
apply recipes in repo ──> git branch shipseo/<date>
       │
       ▼
build + serve locally ──> crawl localhost ──> after.json
       │
       ▼
diff before/after ──> report.md ──> PR body
       │
       ▼
open PR (or stop and hand over, if ship mode is "review")
```

If the build fails, the fix is reverted and recorded as deferred. If a finding still fires after the fix, the PR is not opened for that finding.

## Finding schema

```json
{
  "id": "title.missing",
  "severity": "high",
  "url": "https://example.com/pricing",
  "evidence": "No <title> element in server HTML",
  "data": { "h1": "Pricing" },
  "fix": {
    "kind": "metadata",
    "recipe": "Add a <title> of 40 to 60 characters: primary query + benefit + brand. Use the H1 as the starting point.",
    "safe": true
  },
  "verify": "Re-crawl: <title> present, 10 to 70 characters, unique across the site"
}
```

- `id` is `<area>.<problem>` and stable across versions. Tests assert on ids.
- `severity` is one of `critical`, `high`, `medium`, `low`.
- `evidence` is a sentence a human can check in view-source.
- `fix.safe` is true when the change cannot alter rankings for the worse (adding a missing tag, fixing a broken link). Unsafe fixes (changing an existing title, adding a redirect) need the user's ship mode to be `merge` or an explicit go-ahead.
- `verify` is what the agent re-checks after rebuilding.

## Checks in v0.1

| id | Severity | Evidence | Safe |
|---|---|---|---|
| `http.not-200` | critical | Sitemap or linked URL returns non-200 | no |
| `http.redirect-chain` | medium | More than one hop to final URL | yes |
| `http.mixed-host` | medium | Internal links mix www and non-www or http and https | yes |
| `title.missing` | high | No `<title>` | yes |
| `title.duplicate` | high | Same title on more than one URL | no |
| `title.length` | low | Under 10 or over 70 characters | no |
| `title.generic` | medium | Title is Home, Untitled, Index or the bare domain | no |
| `meta.description.missing` | medium | No meta description | yes |
| `meta.description.duplicate` | medium | Same description on more than one URL | no |
| `meta.description.length` | low | Under 50 or over 160 characters | no |
| `h1.missing` | medium | No `<h1>` in server HTML | yes |
| `h1.multiple` | low | More than one `<h1>` | no |
| `canonical.missing` | medium | No `rel=canonical` | yes |
| `canonical.mismatch` | high | Canonical points elsewhere and that page canonicals back or is non-200 | no |
| `canonical.relative` | low | Canonical is not absolute | yes |
| `robots.noindex-in-sitemap` | critical | URL is in sitemap and has noindex | no |
| `robots.noindex-conflict` | high in sitemap, else medium; high for robots.txt Noindex lines | Robots meta, googlebot meta and X-Robots-Tag disagree (one says index, another noindex), or robots.txt carries Noindex lines Google ignores | no |
| `robots.blocked-in-sitemap` | critical | Sitemap URLs disallowed by robots.txt, one finding per Disallow rule | no |
| `robots.no-sitemap-directive` | low | robots.txt has no `Sitemap:` line | yes |
| `sitemap.missing` | high | No sitemap at robots.txt location or /sitemap.xml | yes |
| `sitemap.invalid` | high | Sitemap is not parseable XML | yes |
| `sitemap.orphan` | low | Crawled URL not in sitemap | yes |
| `links.broken-internal` | high | Internal link returns 4xx or 5xx | yes |
| `schema.invalid-json` | high | JSON-LD block fails to parse | yes |
| `schema.missing-context` | medium | JSON-LD without `@context` | yes |
| `schema.home-missing-org` | low | Home page has no Organization or WebSite | yes |
| `og.missing` | low | No og:title, og:description or og:image | yes |
| `html.lang-missing` | low | `<html>` has no `lang` | yes |
| `html.viewport-missing` | medium | No viewport meta | yes |
| `html.thin-server-html` | low (medium when client-rendered) | Under 100 words in server HTML; client-rendered when under 50 words in over 100 KB | no |
| `images.alt-missing` | low | Images without alt (count and first three) | yes |
| `ai.bots-blocked` | medium | robots.txt blocks an AI search or user-fetch agent (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, bingbot, Applebot, DuckAssistBot, MistralAI-User) from the whole site, including through `User-agent: *` | no |
| `ai.llms-txt-missing` | low | No /llms.txt | yes |
| `http.origin-redirect` | medium (low for a plain two-hop http://www) | http, www or non-www variant takes extra hops or lands somewhere other than the home page; www twins only checked on apex domains | no |
| `robots.sitemap-404` | medium | robots.txt declares a sitemap that is not 200 | yes |
| `sitemap.no-lastmod` | low | Valid sitemap with no lastmod on any entry | yes |
| `links.redirected-internal` | low | Internal link goes through a redirect | yes |
| `og.image-unreachable` | medium | og:image URL is not 200 | yes |
| `ai.bots-blocked-at-edge` | medium | Home page 200 to a browser UA, not to GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot or Claude-SearchBot | no |
| `ai.llms-txt-thin` | low | llms.txt exists but has no H1 or no links | yes |

| `images.dimensions-missing` | low | Images without width and height or aspect-ratio | yes |
| `hreflang.invalid-code` | medium | hreflang value is not a valid language or language-region code (en-UK, uk) | yes |
| `hreflang.no-self` | medium | Page lists alternates but not itself | yes |
| `hreflang.not-reciprocal` | high | An alternate does not link back | yes |
| `hreflang.target-not-200` | high | An alternate returns non-200 | yes |
| `ai.training-bots-blocked` | low | robots.txt blocks a training crawler (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, meta-externalagent, Amazonbot, CCBot) from the whole site | no |
| `ai.pages-blocked-for-ai` | medium | Indexable pages Googlebot may fetch are disallowed for an AI search agent (one finding per site) | no |
| `ai.snippet-blocked` | medium (high on the home page) | `nosnippet` or `max-snippet:0` in robots meta, googlebot meta or X-Robots-Tag: excluded from AI Overviews and AI Mode | no |
| `ai.content-unstructured` | low | 600 or more words with fewer than two h2 or h3 headings | no |
| `schema.org-no-sameas` | low | Home page Organization or Person has no `sameAs` | yes |
| `schema.article-incomplete` | low | Article-type JSON-LD without headline, datePublished, dateModified or author | yes |
| `schema.product-incomplete` | medium (low when only recommended fields are missing) | Product JSON-LD without name, image, or an Offer with price, priceCurrency and availability (or a review or rating): not eligible for product rich results | yes |
| `schema.localbusiness-incomplete` | medium (low when only recommended fields are missing) | LocalBusiness-type JSON-LD without name or address, or without telephone, opening hours or url | yes |
| `schema.service-incomplete` | low | Service JSON-LD without name, description, provider or areaServed | yes |
| `schema.offer-unmarked` | medium | Indexable page (not the home page) shows a price and a short buy, book or quote action, but has no Product, Offer, Service, LocalBusiness or similar JSON-LD | yes |
| `schema.page-missing` | low | Indexable page (not the home page) has no JSON-LD at all | yes |

Fifty-seven checks. `--profile news` raises the title length limit to 110. Each one has a fixture test that makes it fire and a fixture test that makes it pass. Checks that look at one kind of markup (articles, products, services, local businesses, the home Organization) are listed under "Nothing to check" in the report when the site has none, rather than as passed.

## Framework adapters

The fix skill needs to know where a title comes from. Adapters are documentation, not code: a table per framework of "finding id to file pattern to edit shape". v0.1 covers:

- Next.js app router (`metadata` export, `generateMetadata`, `app/sitemap.ts`, `app/robots.ts`)
- Next.js pages router (`next/head`, `next-seo`)
- Astro (`<head>` in layouts, `@astrojs/sitemap`)
- SvelteKit (`<svelte:head>`, `+layout.svelte`)
- Hugo (`layouts/partials/head.html`, front matter)
- Plain HTML (edit the file)

Anything else: the agent greps for the current title text, and if it cannot find a single source, the finding is deferred with "source not located".

## Edge cases

- Site behind auth or Cloudflare challenge: crawl returns 403 everywhere. Stop, report, do not open a PR.
- Sitemap index with thousands of URLs: cap at 500 URLs by default, `--max` to override, sample evenly across the sitemap.
- Repo is not the site (marketing site is a separate repo): `--repo` flag, otherwise the agent asks.
- Build takes more than 10 minutes: the verify skill times out and reports, no PR.
- Local build serves on a different base URL: `shipseo crawl --base http://localhost:3000 --urls before.json` re-checks the same paths on the new host.
- Finding fixed by the user between crawl and PR: diff shows it as "fixed elsewhere", not claimed.

## Acceptance criteria for v0.1

1. `npx shipseo crawl https://example.com` finishes on a 50-page site in under 60 seconds and writes `findings.json` and `report.md`.
2. Every check id in this spec has a passing fixture test for both the firing and non-firing case.
3. `shipseo diff before.json after.json` produces a Markdown table with fixed, still-open, new and fixed-elsewhere counts.
4. `/shipseo https://<site>` in Claude Code on a Next.js site with a missing description opens a PR that adds it, with the before/after table in the body, and no other file changes.
5. Installing with `npx skills add <owner>/shipseo` puts the four skills in place and `/shipseo` triggers.
6. No Python, no browser, no network calls other than to the target site.
