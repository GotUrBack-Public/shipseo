<div align="center">

<a href="https://nate-dawg-519.github.io/shipseo/"><img src="site/favicon.svg" width="76" height="76" alt="ShipSEO logo"></a>

# ShipSEO

### Every SEO tool produces a report. ShipSEO produces a pull request.

Free, open source technical SEO that fixes your site in its own repository, re-crawls the build to prove every fix, and opens one pull request you can merge. No code? The web checker gives you a plain-English to-do list for Wix, Squarespace, WordPress or Shopify instead.

[![CI](https://github.com/nate-dawg-519/shipseo/actions/workflows/ci.yml/badge.svg)](https://github.com/nate-dawg-519/shipseo/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/shipseo?color=1c7440&label=npm)](https://www.npmjs.com/package/shipseo)
[![Node](https://img.shields.io/badge/node-%E2%89%A522-1c7440)](https://nodejs.org/)
[![Licence](https://img.shields.io/github/license/nate-dawg-519/shipseo?color=1c7440&label=licence)](LICENSE)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/nate-dawg-519/shipseo/badge)](https://scorecard.dev/viewer/?uri=github.com/nate-dawg-519/shipseo)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/18411/badge)](https://www.bestpractices.dev/projects/18411)
[![Security](https://github.com/nate-dawg-519/shipseo/actions/workflows/security.yml/badge.svg)](https://nate-dawg-519.github.io/shipseo/security/)
[![Checks](https://img.shields.io/badge/checks-64%20tested-1c7440)](https://nate-dawg-519.github.io/shipseo/guide/#checks)
[![Buy me a coffee](https://img.shields.io/badge/buy%20me%20a-coffee-1c7440)](https://ko-fi.com/shipseo)
[![Stars](https://img.shields.io/github/stars/nate-dawg-519/shipseo?style=flat&color=1c7440)](https://github.com/nate-dawg-519/shipseo/stargazers)

**[Website](https://nate-dawg-519.github.io/shipseo/)** · **[Check a site in your browser](https://nate-dawg-519.github.io/shipseo/check/)** · **[Guide](https://nate-dawg-519.github.io/shipseo/guide/)** · [Quick start](#quick-start) · [Install](#install) · [Checks](#what-it-checks) · [Proof](#proof-not-promises) · [FAQ](#faq)

<sub>Works in <b>Claude Code</b>, <b>Cursor</b>, <b>Codex</b> and any agent that reads <code>SKILL.md</code>, plus a plain CLI and a GitHub Action.</sub>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-hero-dark.png">
  <img src="docs/assets/readme-hero-light.png" width="820" alt="A ShipSEO pull request. Its body is a before and after table: pages with broken internal links 16 to 0, leaked tracking tags 333 to 0, dead links in article sources 61 to 0, total findings 79 to 64, each verified by a re-crawl, with no regressions.">
</picture>

</div>

## Who it is for

There are two ways in, depending on how you edit your site.

| You edit your site... | Use | What you get |
|---|---|---|
| **In a website builder or dashboard** (Wix, Squarespace, WordPress, Shopify, Webflow, GoDaddy): small businesses, tradespeople, charities, individuals | **[The web checker](https://nate-dawg-519.github.io/shipseo/check/)**. Paste your address; nothing to install | A to-do list in plain English, most important first, with steps for your builder. Where only your platform or web designer can fix something, a message ready to copy and send. Copy it or download it as text. |
| **In code, in a Git repository** (Next.js, Astro, Hugo, Eleventy, Jekyll, plain HTML and so on): developers and agencies | **`/shipseo` in Claude Code, Cursor or Codex**, or the `shipseo` CLI | The fixes made in your source, proved by a re-crawl of the build, and opened as one pull request. A GitHub Action keeps them fixed. |

The checks are the same 64 either way. Developers can get the plain list too: `shipseo check` writes `fixes.md` next to the report.

Run a small business and would rather someone else looked? [Ask for a free check](https://github.com/nate-dawg-519/shipseo/issues/new?template=free_check.yml).

## Works with

What ShipSEO can do for each kind of site today. Every public website can be checked; the difference is how the fixes reach it.

| Site built with | Check it | Plain-English steps | Fixes made for you (pull request) |
|---|---|---|---|
| **Wix** | Yes, detected automatically | Yes: SEO basics, redirects, alt text, robots.txt editor, business info | No: Wix sites have no repository. The steps say what to click, and what to send Wix support when only Wix can change it |
| **Squarespace** | Yes, detected automatically | Yes: page SEO settings, URL mappings, alt text, AI crawler setting, business information | No, as for Wix |
| **WordPress** | Yes, detected automatically, including Yoast SEO, Rank Math, All in One SEO and SEOPress | Yes, naming your SEO plugin's fields | Only for theme or site code kept in Git |
| **Shopify** | Yes, detected automatically | Yes: search engine listings, Preferences, URL redirects, alt text | Only for a theme kept in Git (Shopify's GitHub integration) |
| **Webflow**, **GoDaddy Website Builder** | Yes, detected automatically | Yes, for the most common fixes; general steps for the rest | No |
| **Next.js, Astro, Nuxt, SvelteKit, Gatsby, Hugo, Eleventy, Jekyll, plain HTML, your own build** | Yes | Yes, general steps | **Yes**: the whole fix, rebuild, re-crawl and PR loop |
| **Anything else** | Yes | General steps, plus a message to send whoever built it | If the source is in Git |

| Also works with | |
|---|---|
| Agents | Claude Code, Cursor, Codex and any agent that reads `SKILL.md` |
| CI | GitHub Actions (`uses: nate-dawg-519/shipseo@v1`) |
| Data you already have, optional | Google Search Console export (`--gsc`), Chrome UX Report, PageSpeed Insights, DataForSEO; see `shipseo connect` |
| Runs on | Node.js 22 or later on macOS, Linux, Windows and a Raspberry Pi. The web checker needs only a browser |

## The problem

You run an SEO audit and get a list of 400 URLs. Then someone has to work out which template sets each title, change it, deploy, and check it actually worked. **That second half is the real work, and it is where most SEO advice goes to die.**

On the 20 well-known sites ShipSEO was tested on, the same pattern showed up again and again. Five had no canonical tag on almost any page. Three had no sitemap. Eighteen had images without dimensions. Every one of those is **one line in one template**, yet a typical audit tool lists it 150 times and leaves the rest to you.

## What ShipSEO does about it

ShipSEO does the second half. Point it at your live site from inside the site's repository:

```mermaid
flowchart LR
    A["Crawl the live site<br/>64 tested checks"] --> B["Fix the source<br/>the template, not 150 pages"]
    B --> C["Build and re-crawl<br/>every URL, locally"]
    C -->|"still failing or<br/>something new broke"| B
    C -->|"all clear"| D["Open one PR<br/>before/after as its body"]
```

Three rules hold for every run:

1. **Every finding carries a fix recipe and a verification test.** A check that cannot say how to fix the problem and how to prove it is fixed does not ship.
2. **No pull request without a passing re-crawl.** Anything still failing is dropped from the change. Anything newly broken blocks it.
3. **Metadata, not prose.** It changes titles, descriptions, canonicals, robots rules, sitemaps, redirects, structured data, alt text, Open Graph and `llms.txt`. It never rewrites your copy unless you ask.

## Highlights

| | |
|---|---|
| **Fixes, not findings** | Finds where each value is generated (a Next.js layout, an Astro component, a Hugo partial, your own build script) and changes it there. |
| **Proves its work** | Rebuilds your site, serves it locally and re-checks every URL from the first crawl before anything is opened. |
| **Built for small businesses too** | The plain to-do list opens with **Fix this first** when the whole site is hidden from Google, and puts optional items under **Can wait**. Local checks catch a phone number you can't tap to call, missing opening hours or map, a free wixsite or godaddysites address, business details that don't match the pages, and leftover "Sample Page" content. For a plumber, café or salon it drafts the LocalBusiness block from what the site already shows. |
| **Worst things first** | Every report opens with findings grouped by cause: what stops pages being indexed, then mixed signals, then how you show up, then housekeeping. Add a Search Console export and each group is ranked by the traffic the affected pages earn. |
| **Thinks in templates** | 300 article pages without a description become *template: /article/ (300 of 300 pages)* and one fix, not 300. |
| **Safe by default** | Only fixes that cannot make rankings worse are applied unless you say otherwise. Judgement calls go under *Needs a decision*. |
| **Ready for AI search (GEO)** | Checks whether AI search agents (OAI-SearchBot, Claude-SearchBot, PerplexityBot, bingbot and friends) can read and quote you, in robots.txt, at the CDN and through `nosnippet`, separates them from training crawlers, and checks `llms.txt`, `sameAs` and article structured data. |
| **Private by design** | Talks only to your site, enforced by a host allowlist. No telemetry, no account, no API keys needed. |
| **Light** | Node 22 or later and one dependency. No Python, no headless browser. Runs on a Raspberry Pi. |
| **Stays fixed** | A GitHub Action comments on every pull request and fails the build when a regression appears. |

## Quick start

**See what is wrong with any site.** Nothing to install but Node, and nothing is changed:

```bash
npx shipseo check https://your-site.com
```

```
60 pages, 14 findings (critical 1, high 4, medium 6, low 3), 9 safe fixes
wrote shipseo/before.json and shipseo/report.md
```

No Node? [Check a site in your browser](https://nate-dawg-519.github.io/shipseo/check/) instead: the same checks on up to 100 pages, free, no account.

**Get the fixes as a pull request.** In your site's repository, in Claude Code, Cursor or Codex:

```
npx skills add nate-dawg-519/shipseo
/shipseo https://your-site.com
```

**Keep it fixed.** Add the Watch workflow and a `.shipseo.json` of defaults in one go:

```bash
npx shipseo init https://your-site.com --fail-on high
```

> [!TIP]
> Run `shipseo` with no arguments and it asks which of the four modes you want. The [guide](https://nate-dawg-519.github.io/shipseo/guide/) walks through each one.

## Four ways to use it

| Mode | For | Command | You get |
|---|---|---|---|
| **Check** | Anyone, no repo needed | `shipseo check <url>` | A report that opens with *ship today*, *needs a decision* and *passed*. Changes nothing |
| **Fix** | Developers with the site's repo | `/shipseo <url>` | One pull request with the before/after proof |
| **Watch** | Teams who deploy often | `shipseo init <url>` | A GitHub Action that comments on every PR and fails on regressions |
| **Deep** | Anyone who wants more | `shipseo connect` | Real-user Core Web Vitals and Search Console data (free), rankings and AI search citations, with your own keys, cheapest first, capped by `--budget` |

## Install

Pick your setup. Every route needs **Node.js 22 or later** and nothing else.

<details open>
<summary><b>Claude Code</b></summary>

<br>

As a plugin, with the helper agent that splits fixes across files on large sites:

```
/plugin marketplace add nate-dawg-519/shipseo
/plugin install shipseo@shipseo
```

Or as plain skills: `npx skills add nate-dawg-519/shipseo`.

**Run:** open your site's repository and type `/shipseo https://your-site.com`. For a report only, `/shipseo-audit https://your-site.com`.

**Check it worked:** `/shipseo` appears in the slash command list.

</details>

<details>
<summary><b>Cursor</b></summary>

<br>

```bash
npx skills add nate-dawg-519/shipseo
```

**Run:** in Agent mode, in your site's repository, ask: *use the shipseo skill on https://your-site.com*.

</details>

<details>
<summary><b>Codex</b></summary>

<br>

```bash
npx skills add nate-dawg-519/shipseo
```

**Run:** in your site's repository, ask Codex to *run shipseo on https://your-site.com*.

</details>

<details>
<summary><b>Any other agent</b></summary>

<br>

The skills are plain `SKILL.md` files in [`skills/`](skills/). `npx skills add nate-dawg-519/shipseo` installs them for most agents. Otherwise copy the folders into wherever your agent reads skills from.

</details>

<details>
<summary><b>CLI only</b></summary>

<br>

```bash
npx shipseo check https://your-site.com   # one-off
npm install -g shipseo                     # or keep it installed
```

The CLI works in any shell, script or CI system. See the [CLI reference](https://nate-dawg-519.github.io/shipseo/guide/#cli).

</details>

<details>
<summary><b>GitHub Actions</b></summary>

<br>

```yaml
# .github/workflows/shipseo.yml
name: ShipSEO
on:
  pull_request:
  push:
    branches: [main]
jobs:
  seo:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v7
      - uses: nate-dawg-519/shipseo@v1   # every 1.x release; pin @v1.0.0 for an exact version
        with:
          url: https://your-site.com
          fail-on: high
```

Inputs, outputs, deploy previews and baselines are covered in [docs/WATCH.md](docs/WATCH.md).

</details>

<details>
<summary><b>From source</b></summary>

<br>

```bash
git clone https://github.com/nate-dawg-519/shipseo.git
cd shipseo && npm install && npm link
cp -r skills/* ~/.claude/skills/
```

</details>

## What it checks

**64 checks, each with a test site that makes it fire and a clean one that keeps it quiet.** Every check only talks to your own site.

| Area | What it catches |
|---|---|
| **Links** | Broken internal links, with the cause (tracking suffix, wrong path, deleted) and the live URL to use. Links through redirects |
| **Indexing** | Sitemap pages that are noindex or blocked by robots.txt. Robots meta tags and X-Robots-Tag headers that disagree, and Noindex lines in robots.txt that Google ignores. Missing, invalid or out-of-date sitemaps, lastmod dates in the wrong format, curly quotes. Pages left out of the sitemap |
| **Titles and descriptions** | Missing, duplicated, too long, too short or generic. Pages you've marked noindex are left alone |
| **Canonicals** | Missing or relative, plus the ones that matter: loops, broken targets, sitemap conflicts |
| **Redirects and HTTP** | Dead pages, redirect chains, mixed http and https, www variants that take more than one hop |
| **AI search** | AI search agents blocked in robots.txt (including through `User-agent: *`) or at the CDN. Pages open to Google but closed to AI agents. Training crawlers blocked, reported as a choice. `nosnippet` keeping pages out of AI Overviews. Long pages with no sections to quote. Missing or thin `llms.txt` |
| **Structured data** | JSON-LD that does not parse or has no context. No Organization or WebSite on the home page. Organization without `sameAs`. Articles without headline, dates or author |
| **Page basics** | h1s, `lang`, viewport, content only rendered in the browser, images without alt or dimensions, Open Graph and share images |
| **International** | hreflang codes, self-reference, reciprocity and dead alternates (only on sites that use hreflang) |

<details>
<summary><b>All 64 check ids</b></summary>

<br>

`http.not-200` `http.redirect-chain` `http.mixed-host` `http.origin-redirect` `title.missing` `title.duplicate` `title.length` `title.generic` `meta.description.missing` `meta.description.duplicate` `meta.description.length` `h1.missing` `h1.multiple` `canonical.missing` `canonical.relative` `canonical.mismatch` `robots.noindex-in-sitemap` `robots.blocked-in-sitemap` `robots.no-sitemap-directive` `robots.sitemap-404` `sitemap.missing` `sitemap.invalid` `sitemap.no-lastmod` `sitemap.orphan` `sitemap.lastmod-format` `sitemap.curly-quotes` `robots.noindex-conflict` `links.broken-internal` `links.redirected-internal` `schema.invalid-json` `schema.missing-context` `schema.home-missing-org` `og.missing` `og.image-unreachable` `html.lang-missing` `html.viewport-missing` `html.thin-server-html` `images.alt-missing` `images.dimensions-missing` `hreflang.invalid-code` `hreflang.no-self` `hreflang.not-reciprocal` `hreflang.target-not-200` `ai.bots-blocked` `ai.bots-blocked-at-edge` `ai.llms-txt-missing` `ai.llms-txt-thin` `ai.training-bots-blocked` `ai.pages-blocked-for-ai` `ai.snippet-blocked` `ai.content-unstructured` `schema.org-no-sameas` `schema.article-incomplete` `schema.product-incomplete` `schema.localbusiness-incomplete` `schema.service-incomplete` `schema.offer-unmarked` `schema.page-missing` `robots.site-blocked` `local.phone-not-tappable` `local.contact-details-missing` `local.free-subdomain` `content.leftover-template` `local.nap-mismatch`

The [guide](https://nate-dawg-519.github.io/shipseo/guide/#checks) gives the severity, fix type and description of each, with a filter.

</details>

<details>
<summary><b>What a finding looks like</b></summary>

<br>

```json
{
  "id": "meta.description.missing",
  "severity": "medium",
  "url": "https://example.com/pricing/",
  "evidence": "No meta description",
  "fix": {
    "kind": "metadata",
    "recipe": "Add a meta description of 120 to 155 characters that states what the page offers and who it is for.",
    "safe": true
  },
  "verify": "Re-crawl: meta description present, 50 to 160 characters, unique across the site"
}
```

`fix.safe` is true when the change cannot make rankings worse, such as adding a missing tag or fixing a broken link. Everything else is listed under *Needs a decision* unless you run in merge mode or approve it.

</details>

## Real-world data, free

The crawl says what is wrong with the HTML. Three free sources say what real people and Google actually saw, and each one is joined to the crawl rather than pasted next to it.

**Search Console.** Export the Performance report (Performance > Search results > Export > Download CSV) and pass the zip. No API, no key, nothing sent anywhere:

```bash
shipseo check https://your-site.com --gsc ~/Downloads/your-site-Performance-on-Search.zip
```

Or connect the API once with a service account (`shipseo connect` shows the steps) and every check compares the last 28 days with the 28 before.

| Check | Fires when |
|---|---|
| `gsc.traffic-page-broken` | A page that earned clicks now returns 4xx or 5xx (critical from 10 clicks) |
| `gsc.traffic-page-noindex` | A page that earned clicks now carries noindex |
| `gsc.traffic-page-orphan` | A live page with clicks that no crawled page links to and the sitemap leaves out |
| `gsc.low-ctr` | Page one, 300+ impressions, and click-through under half a rough benchmark for that position |
| `gsc.clicks-dropped` | API only: a page lost half or more of its clicks against the previous 28 days |

The report adds totals, top pages and *striking distance* queries (positions 8 to 20 with real impressions).

**Chrome UX Report.** A free Google Cloud key with the Chrome UX Report API enabled, as `SHIPSEO_CRUX_KEY` (a PageSpeed key works if that API is enabled on its project). Six months of weekly site-wide Core Web Vitals on phones, plus each key page. It flags the whole site (`cwv.origin-*`), single pages (`cwv.lcp`, `cwv.inp`, `cwv.cls`, the same ids as PageSpeed so nothing is counted twice) and anything 15% or more worse than four weeks ago (`cwv.worsening-*`).

**Trends between runs.** Every `shipseo check` adds a line to `shipseo/history.jsonl`. The next report opens with *Since last run*: findings by severity, which checks moved, and Core Web Vitals and clicks then and now. `shipseo trend` prints the whole timeline. Commit the file next to `before.json` and Watch mode carries it into each run.

> [!IMPORTANT]
> CrUX data is public. Search Console data is not: totals and the top 20 pages and queries land in `before.json`, and totals in `history.jsonl`. Don't commit those files to a public repo if that matters to you.

## Proof, not promises

| Run | What happened |
|---|---|
| **futuretechnologyhq.com**, 600 pages | First real run. Found 61 dead links, 17 wrong path prefixes and 333 leaked tracking tags, all from one build script. The fix was four lines. Broken-link pages went from 16 to 0. [Details](docs/proof/README.md) |
| **20 well-known sites**, 3,000 pages | GOV.UK, the NHS, MDN, Stripe, Shopify, Next.js, Astro, Hugo, WordPress and more. No crashes and no off-site requests. [The write-up](docs/proof/20-sites.md), including what ShipSEO got wrong first and how that was fixed |
| **11ty.dev**, Eleventy | No canonical on 119 of 120 pages. A two-line template fix cleared 117 of them on a local rebuild. [The proof log](docs/proof/README.md) |
| **12 UK small business sites**, Wix, Squarespace, WordPress, Shopify, Webflow and GoDaddy | Builder detected on all twelve. Found a salon whose robots.txt blocks all of Google, a roofer linking to six dead pages and a shop with broken product markup. Two re-runs found 8, then 3, false positives in the new local checks; all fixed and tested. Businesses not named. [The write-up](docs/proof/small-business/README.md) |
| **Community requests**, December 2026 | Every change people asked for after launch, each with a test and a before and after run. [You asked, we built](https://nate-dawg-519.github.io/shipseo/requests/) and [the proof](docs/proof/feedback/README.md) |

> [!NOTE]
> The 20-site run is a stress test of the crawler, not an audit of anyone's SEO. Every number in it can be checked against the raw reports in [`docs/proof/`](docs/proof/).

## How it compares

| | ShipSEO | Audit tools and SEO skill packs |
|---|---|---|
| **You get** | A pull request you can merge, or a plain-English to-do list for your website builder | A report, a score or advice |
| **Checks its own work** | Yes. It rebuilds and re-crawls before opening anything | No |
| **Every check tested** | 64, each with a fire and a silent fixture (200+ tests) | Varies |
| **Needs** | Node | Often Python, a headless browser, paid APIs |
| **Your data goes to** | Your site only, enforced in code | Varies |
| **Covers** | Technical SEO and AI crawler access. Search Console and real-user Vitals free; rankings and AI citations with your own keys | Often broader: keywords, content, local |

ShipSEO deliberately does one job. For keyword research, content strategy or local listings, use it alongside a broader tool such as [claude-seo](https://github.com/AgriciDaniel/claude-seo).

## Privacy

ShipSEO only ever contacts the site you point it at, plus your local build if you pass `--base`. There is no telemetry, no analytics and no account, and nothing is sent to the authors. Every request goes through a host allowlist, so anything off-site is refused before it is sent and counted in the report, and so is any internal address you did not name yourself. Pages robots.txt disallows are skipped unless you pass `--ignore-robots`. Provider keys, if you add any, go to that provider alone and are scrubbed from every report, log and error.

One honest caveat: when you run the skills inside an AI coding agent, the agent sends what it reads, crawl results included, to its model provider as part of your session. The CLI on its own sends nothing anywhere. Details are in [SECURITY.md](SECURITY.md), and the evidence for every security claim is on the [security page](https://nate-dawg-519.github.io/shipseo/security/).

## FAQ

<details>
<summary><b>Will it rewrite my content?</b></summary>

<br>No. It changes metadata and plumbing only. Your articles and page copy stay as they are unless you ask in the same conversation.

</details>

<details>
<summary><b>What stops it making things worse?</b></summary>

<br>By default only safe fixes are made: adding something missing or repointing something broken. Anything that changes an existing value goes in the pull request as a recommendation. Nothing is opened until a fresh crawl of your build shows the problem gone and nothing new broken.

</details>

<details>
<summary><b>Which frameworks does it understand?</b></summary>

<br>Next.js (app and pages router), Astro, SvelteKit, Hugo, Jekyll, Eleventy, plain HTML and custom build scripts. WordPress sites get a report with exact recipes, since their metadata lives in the database. See <a href="skills/shipseo/references/frameworks.md">frameworks.md</a>.

</details>

<details>
<summary><b>Do I need API keys or a paid SEO tool?</b></summary>

<br>No. All 64 checks work with no keys. If you want Core Web Vitals, rankings or AI citations too, <code>shipseo connect</code> lists the providers it can use with a key you hold, what each costs, and lets you cap spend per run.

</details>

<details>
<summary><b>My site is huge. Will it cope?</b></summary>

<br>A 600-page site crawls in under 30 seconds. For bigger sites, raise <code>--max</code>. If a crawl stops early, the report says how much was left out, so a partial crawl is never passed off as the whole site.

</details>

<details>
<summary><b>Will the output format change under me?</b></summary>

<br>Not without a major version. Check ids, the finding shape, the result files, CLI commands, exit codes and the Action's inputs are frozen in <a href="docs/CONTRACT.md">a contract</a>, and a test fails the build if any of it drifts.

</details>

## Roadmap

- [x] 44 tested checks, the fix loop, Watch mode and deep mode (0.3)
- [x] First npm release, publishing from a tag, pinned Actions, Node 22+ (0.3.1)
- [x] Search Console import, Chrome UX Report field data, trends since the last run, AI search checks, the web checker (1.0)
- [x] 1.0: the contract is frozen and `@v1` is tagged for the Action
- [x] Plain-English steps for Wix, Squarespace, WordPress, Shopify, Webflow and GoDaddy, findings grouped by cause, Search Console impact ranking (1.1)
- [x] Small business checks: Fix this first, Can wait, local business checks and LocalBusiness drafts, tested on twelve real sites; 64 checks (1.2)
- [ ] Scheduled runs that commit their history back to the repo, Search Console URL Inspection for key pages
- [ ] Content checks that need a model, such as intent match and duplicate paragraphs, behind a flag

Not planned: backlinks, rank tracking, or anything that needs a paid API to be useful.

## Contributing

Bug reports, false positives, framework notes and new checks are all welcome, and false positives are the most useful report of all. Start with [CONTRIBUTING.md](CONTRIBUTING.md), which covers setup, how the code is laid out and how to add a check.

```bash
git clone https://github.com/nate-dawg-519/shipseo.git && cd shipseo
npm install
npm test          # 164 tests against fixture sites served on localhost
npm run dev -- check https://example.com
```

Please read the [code of conduct](CODE_OF_CONDUCT.md). For help, see [SUPPORT.md](SUPPORT.md). Security problems go through [SECURITY.md](SECURITY.md), never a public issue.

If ShipSEO saved you an afternoon, a star helps other people find it.

<a href="https://star-history.com/#nate-dawg-519/shipseo&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=nate-dawg-519/shipseo&type=Date&theme=dark">
    <img alt="Star history of ShipSEO" src="https://api.star-history.com/svg?repos=nate-dawg-519/shipseo&type=Date" width="600">
  </picture>
</a>

## Support ShipSEO

ShipSEO is free and always will be, and the web checker runs at my own cost. If it saved you time, you can [buy me a coffee](https://ko-fi.com/shipseo). Stars, bug reports and pull requests help just as much.

## Licence

[Apache License 2.0](LICENSE). Free to use, change and share, for personal or commercial work, with an explicit patent grant. Keep the licence and [NOTICE](NOTICE) with copies you share, and do not use the ShipSEO name or logo to suggest your fork or product is ShipSEO or is endorsed by it. See the [name and logo policy](TRADEMARKS.md).

<div align="center">
<sub>Made in Leeds by <a href="https://github.com/nate-dawg-519">Nath</a> and <a href="https://github.com/nate-dawg-519/shipseo/graphs/contributors">contributors</a>.</sub>
</div>
