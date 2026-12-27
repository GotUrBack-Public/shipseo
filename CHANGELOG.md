# Changelog

## 1.2.1

A security update. Upgrade with `npm i -g shipseo@latest`, or keep using `npx -y shipseo`, which fetches it.

- **Safer parsing of untrusted pages.** Before a page is parsed, one linear pass checks how deeply its elements nest and how many there are. Past 400 levels or 100,000 elements, the rest of the page is cut off, the page record says so (`parseLimited`) and the report notes it. This protects the CLI and the web checker from the slowdowns and crashes that very deeply nested or very wide pages cause in domutils, which ShipSEO uses through cheerio (GHSA-42h4-gpjh-8xhf, GHSA-qx47-vpjg-465w, GHSA-f3vc-4w2g-4762, GHSA-5pwf-qwq7-cwxj, GHSA-pvqx-4ghw-x6gp, GHSA-67qx-9g9r-35qr). Real pages are far below both limits, and results on them are unchanged. `npm audit` will still list these advisories after you install: the fixed domutils does not work with cheerio yet, and this guard is what stands in for it until it does.
- **Not covered by this release: parse5 GHSA-wp8c-jm64-5g84.** The repository pins parse5 8.1.1, which fixes it for the web checker, but that pin does not travel with the npm package: npm installs the parse5 version cheerio asks for (7.x), and there is no fixed 7.x. It will be fixed for npm users when cheerio moves to parse5 8.1.1 or later.
- For maintainers: CI and the publish workflow check `npm audit` through `scripts/audit.mjs`, which allows only the six domutils advisories above, listed with the reason and the condition for removing them in `.github/audit-allowlist.json`. Any other advisory at moderate or above still fails the build.

## 1.2.0

Tested on twelve real small business sites (Wix, Squarespace, WordPress, Shopify, Webflow, GoDaddy); see `docs/proof/small-business/`.

For small businesses, from what those twelve sites showed:

- Reports, `fixes.md` and the web checker open with **Fix this first** when the whole site is hidden from Google (new check `robots.site-blocked`, critical: robots.txt disallows the home page for Googlebot, or the home page says noindex), and with **Only part of the site was checked** when the crawl could see only one or two pages. `headlines()` is shared by all three; the web report carries `headlines`.
- The to-do list leads with what matters. Optional items (llms.txt, AI training crawlers, subheadings, pages with no structured data) and low items only a hosted builder can change go under a **Can wait** section at the end (`PlainFix.later`, `isLater()`, `later` on guides). The technical report is unchanged.
- Local businesses are treated as local. When a page shows a UK phone number or postcode, `schema.home-missing-org` is medium, names the most specific type the home page's words point to (Plumber, RoofingContractor, HairSalon, CafeOrCoffeeShop and more) and carries `data.draft`, a LocalBusiness block filled in only from what the site shows.
- Four new checks: `local.phone-not-tappable` (medium: a phone number with no tel: link anywhere), `local.contact-details-missing` (low: no phone, opening hours or Google Maps/Business Profile link on a local site), `local.free-subdomain` (medium: a free godaddysites.com, wixsite.com, myshopify.com or similar address), `content.leftover-template` (medium for "Hello world!", "Sample Page", Uncategorized or lorem ipsum; low for numbered or copied addresses such as about-5 and new-page-4). 63 checks.
- `local.nap-mismatch` (medium): the postcode in the LocalBusiness markup is not one the pages show (a moved shop with old business details). 64 checks.
- Checked against the twelve live sites a second time, which removed eight false positives: text from neighbouring elements is no longer glued together ("NorfolkNR8 6AF"), numbers in tel: links count, the labelled business number comes before a mobile, "24 hours" in aftercare advice is not opening hours, builder map widgets and Get directions buttons count as a map, the contact or visit page is crawled early even when the sitemap fills the page budget, the business name is the part of the title every page shares, trades that visit customers are not told to add opening hours or a map, and a crawl stopped by robots.txt says so instead of blaming scripts. Builder placeholders ("Double-click to edit", a "| Mysite" title, `tel:+10000000000`) count as leftover template content; text the builder hides from visitors does not. Hours written without a weekday ("Open today 08:00 to 17:00") count.
- **Free checks for small businesses.** The home page and the web checker invite small businesses to ask for a free check through a new GitHub issue form (`free_check.yml`), with an opt-in for a named before and after.
- Page records gain `local` (phones, postcodes, opening hours, tel: link, map link, placeholder text, og:site_name), read from the whole page, header and footer included.

- Fixed: a link that failed with a numeric error code crashed the whole run with no report.
- Fixed: `report.md` showed "Platform: Starfield" on GoDaddy sites; it now uses the same builder detection as `fixes.md`.
- Fixed: a site-wide LocalBusiness block (Squarespace prints one on every page) is reported once, with `data.pages`, not once per page.
- Fixed: a Shopify or WooCommerce ProductGroup is checked through its `hasVariant` offers, as Google documents, instead of being told it is not eligible.
- One finding per dead page: `http.not-200` folds the http/https and www copies of a dead URL together (`data.variants`) and lists the pages that link to it (`data.linkedFrom`, `data.linkedFromTotal`). `links.broken-internal` rolls pages with exactly the same broken links (a shared menu or footer) into one finding, on the home page when it is one of them, with `data.pages` and `data.pagesTotal`.
- Fixed: every schema.org LocalBusiness and Organization type now counts (Plumber, Bakery, CafeOrCoffeeShop, ProfessionalService and more), and ProfessionalService or LegalService is no longer checked as a Service offer. Full `https://schema.org/...` types are accepted.

## 1.1.1

From the third round of feedback (20 December, evening), listed with proof on [You asked, we built](https://nate-dawg-519.github.io/shipseo/requests/):

- `robots.noindex-conflict` says which signal wins and why ("the X-Robots-Tag header wins, because Google follows the stricter signal"), and that a deliberate noindex should be repeated in the other signals. `data.winner` records it.
- Search Console impact now separates **protect** (clicks the affected pages already earn) from **untapped** (live pages that earn nothing yet). Blockers and mixed signals on untapped pages are called out as traffic to unlock, because low visibility can be caused by the problem itself. `Impact.untapped` counts them.
- Fix PRs carry a **Live check after deploy** table: URL tested, what the crawler saw before, the exact change, what it should see after, and one `curl` against the public URL, plus `shipseo recheck` for the whole set. The verify skill says plainly that local proof is not shipped proof.
- The fix skill handles metadata spread across pages and components (Next.js `generateMetadata`, Nuxt `useHead` and `useSeoMeta`): find where the winning value is generated and fix it there or in the shared helper, never a competing tag in the layout. New Nuxt section in the framework guide.

## 1.1.0

ShipSEO for everyone, not only developers, from launch feedback: most small businesses, trades and individuals edit their site in Wix, Squarespace, WordPress or Shopify and will never open a terminal.

- Plain-English fixes. Every check now has a plain guide (`src/plain.ts`): what the problem is in everyday words, why it matters, who can fix it (you, your web designer, or your platform), and steps for Wix, Squarespace, WordPress, Shopify, Webflow and GoDaddy, with general steps for anything else. Where only the platform or a developer can fix it, there is a ready-to-send message with the evidence and the suggested fix.
- The web checker shows those steps for each problem, lets the visitor pick their builder, and adds Copy to-do list and Download to-do list (.txt). The technical detail is still one click away.
- The web checker now asks two quick questions before it runs: how you edit your site (Wix, Squarespace, WordPress, Shopify, Webflow, GoDaddy, code, or not sure) and what you want back (a simple to-do list, or the full technical report). The to-do list is grouped by who can do each fix, with tick boxes and a progress bar. Answers and ticks stay in the visitor's own browser.
- `shipseo check` also writes `fixes.md`, the same to-do list, next to `report.md`. `--platform wix|squarespace|wordpress|shopify|webflow|godaddy|other` overrides detection.
- Platform detection: each page records `platform` and, on WordPress, `seoPlugin` (Yoast SEO, Rank Math, All in One SEO, SEOPress). The web report carries the site's `platform` and `seoPlugin`.
- Severity by context. `canonical.missing` is low when the site shows no parameter URLs, no http or www copy answering without a redirect, and no shared titles; medium otherwise, with the reason in the evidence. `hreflang.no-self` is now high: without a self-reference the whole set can be ignored.
- Two new checks: `sitemap.lastmod-format` (low) flags lastmod values that are not W3C Datetime, such as a time with no time zone; `sitemap.curly-quotes` (high in the markup, medium in URLs) flags curly quotes that a word processor put in the sitemap. `SitemapInfo.quality` records both.
- The gov.uk line in [docs/proof/20-sites.md](docs/proof/20-sites.md) is corrected: the noindex on tribunal decisions is almost certainly intended, so the sitemap is the thing to fix.
- Five new checks for the pages that sell, listed below.

Five checks for the pages that sell:

- `schema.product-incomplete`: Product markup without name, image, or an Offer with price, priceCurrency and availability (or a real review or rating). Medium when the page is not eligible for product rich results.
- `schema.localbusiness-incomplete`: LocalBusiness-type markup without name or address (needed for local results), or without phone, opening hours or url.
- `schema.service-incomplete`: Service markup that does not say what, by whom (provider) or where (areaServed).
- `schema.offer-unmarked`: a page that shows a price and a short buy, book or quote button or link, with no Product, Offer, Service or similar markup. Headline links that merely contain "book a" do not count.
- `schema.page-missing`: an indexable page (not the home page) with no structured data at all.

The report now lists checks with nothing to look at (no articles, no products, no services, no home Organization) under "Nothing to check" instead of counting them as passed.

From the second round of feedback (20 December), every item listed with its proof on the new [You asked, we built](https://nate-dawg-519.github.io/shipseo/requests/) page:

- Findings grouped by cause. `report.md` now opens with **By cause**: stops pages being found or indexed, mixed or wrong signals, how you show up in results, housekeeping. The first group is usually short; read it first. Every list in the report, `fixes.md` and the web checker is ordered the same way, and the web checker labels each problem with its group. `causeOf(id)` is exported, and `fix-guides.json` carries the table.
- New check `robots.noindex-conflict` (58 in all): the robots meta tag, the googlebot meta tag and the X-Robots-Tag header disagree (one says index, another noindex), so Google follows the stricter one. High when the sitemap lists the page, medium otherwise. It also flags Noindex lines in robots.txt, which Google has ignored since September 2019.
- Noindex is now read from the googlebot meta tag and from `X-Robots-Tag: none` as well, in every check that skips noindex pages.
- Impact ranking. With a Search Console export (`--gsc`) the By cause tables show the clicks and impressions of the pages each check touches (the whole site's for robots.txt and sitemap findings), and equally serious checks are ranked by that traffic. Severity still comes first: a page that is wrongly noindexed earns nothing, so its traffic says nothing about the fix. `impactOf()` is exported and `GscData.pageStats` holds per-page totals.
- Proof: a local before and after run (`npx tsx scripts/proof-feedback.ts`) on a test site with a problem in every group, written to [docs/proof/feedback/](docs/proof/feedback/README.md).

Security hardening, with a public [security page](https://nate-dawg-519.github.io/shipseo/security/) that links each claim to its evidence. The security work changes no checks or findings.

- New Security workflow on every push and pull request: gitleaks secret scan of the full git history, zizmor audit of the workflows, and dependency review on pull requests. New CodeQL workflow.
- Property-based fuzz tests (fast-check) for the internal-address guard, the web checker's input check and key scrubbing.
- Releases attach the npm tarball and a Sigstore-signed build attestation to the GitHub release. The publish job no longer installs npm at run time; it checks the npm that Node 24 ships.
- The web checker's container base image is pinned by digest.
- The fix and verify skills and the fixer agent now say plainly that crawled site content is untrusted and must never be followed as instructions (prompt injection).
- `.gitignore` keeps environment files, keys and cloud credentials out, and an optional pre-commit hook runs the same secret scan locally.

Fixes to the proof and the report, found on a real run:

- The before/after proof no longer claims what it could not test. A recheck against a local build does not run the http/www origin probes or the AI user-agent probes, and a page that is not 200 in the after-crawl cannot show its on-page findings; all of these now go under "Not re-checked" instead of "Fixed" or "Fixed, but not by this change".
- Platform detection: WordPress is detected from asset URLs (`src`/`href` under `/wp-content/` or `/wp-includes/`), not from any text on the page, and without a home page answer the report uses the framework most pages agree on. An article that mentioned `wp-content/` had labelled a custom static site "WordPress".
- `shipseo --version` prints the version only, not the help.
- Report wording: "1 group" in the robots.txt line.

## 1.0.1

No changes to checks, findings or the CLI. This release is published by npm trusted publishing: the Publish workflow now proves who it is to npm with a short-lived GitHub token, no npm token is stored anywhere, and npm refuses any publish made with a long-lived token. Each version on npm still carries a provenance statement linking it to the exact commit and workflow run.

## 1.0.0

The first stable release. The contract is now frozen: nothing in [`docs/CONTRACT.md`](docs/CONTRACT.md) (check ids, the finding shape, the result files, CLI commands, exit codes, `SHIPSEO_*` variables and the Action's inputs and outputs) changes before 2.0, and a test fails the build if any of it drifts.

- The Action has a `v1` tag: `uses: nate-dawg-519/shipseo@v1` follows every 1.x release and runs the newest 1.x CLI. A full tag such as `@v1.0.0` still pins that exact CLI version, and `shipseo init` and `shipseo watch` still write the exact tag.
- Proof on a site people know: the fix loop's one-line canonical fix for 11ty.dev (239 of 243 pages fixed, nothing else in the build changed) is open as [11ty/docs#2424](https://github.com/11ty/docs/pull/2424).
- Releasing is one command and a tag: `npm run set-version -- X.Y.Z` sets the version everywhere it appears, a test fails CI if any copy is missed, and the Publish workflow now moves the `v1` tag after each release.
- OpenSSF Scorecard runs weekly and on every push to `main`, with a badge in the README.
- [docs/MAINTAINING.md](docs/MAINTAINING.md) sets out the weekly, release and quarterly routine. SUPPORT.md says when issues are read and what is out of scope; SECURITY.md gives fix targets (14 days for critical and high), explains what the hosted web checker sees, and says 0.x gets no fixes.
- The contract has a Node.js policy: 1.x supports every line that is not yet end of life, from 22; a line that reaches end of life may be dropped in the next minor release.
- Built with TypeScript 7 (development only; nothing changes for users).
- Everything below has been on `main` since 0.3.1, including the security fixes, which 0.3.1 on npm did not have. If you use 0.3.1, upgrade.


- Sites hosted in a subfolder (GitHub Pages project sites such as `user.github.io/repo/`, or `/blog/` installs) no longer get false `sitemap.missing` and `ai.llms-txt-missing` findings. After the domain root, the crawler also looks for `sitemap.xml`, `sitemap_index.xml` and `llms.txt` in the folders above the start URL (up to three levels). `llmsTxt.url` records where llms.txt was found.

Paste-a-URL web checker (`web/`, `site/check/`), live at [nate-dawg-519.github.io/shipseo/check/](https://nate-dawg-519.github.io/shipseo/check/). See [docs/web-checker.md](docs/web-checker.md).

- `POST /check` runs the normal crawl with web limits (100 pages, 4 at a time, 45 seconds, 300 link checks, no paid providers) and streams progress as server-sent events. Cloudflare Turnstile, 3 checks an hour and 10 a day per visitor (counted by a salted hash, never the IP), 50 a day in all, a 15-minute report cache per site, two crawls at once, an opt-out list, and logs with counts only.
- The site's new Check a site page renders the report as Ship today, Needs a decision and Passed, with a JSON download. Until an API address is set it says the checker is not live, so a fork of the site cannot point at a server that is not there.
- New public network mode (`new NetworkPolicy([], { publicOnly: true })`) for any shared server: the named site gets no exception from the internal-address check, only http and https on ports 80 and 443, and each socket connects to the address that was checked, so DNS rebinding cannot reach an internal address. Kept-alive connections use their own pool.
- New crawl options: `honourRobotsOptOut` refuses the whole check when robots.txt disallows ShipSEO from the start URL (robots.txt is now fetched before any page), `timeLimitMs` stops the crawl and marks the report partial, and `maxLinkChecks` caps link status checks.
- A Dockerfile (Node 26 LTS, runs as a non-root user) for Cloud Run or any container host, and `deploy/cloud-run/` scripts that keep it inside Google's free tier: one instance, no idle cost, image and upload clean-up, and a budget kill switch that turns billing off at 0.01.

Security and robustness, from a full review of the code, workflows and docs.

- Internal addresses are refused. A site's robots.txt `Sitemap:` line, a redirect or its DNS could point ShipSEO at `localhost`, a private network or a cloud metadata address, and it would fetch it. Every request is now checked against loopback, private, link-local, carrier-grade NAT and multicast ranges after DNS. The site you name and `--base` are still allowed when they are local. `--allow-private` (or `"allowPrivate": true`) lifts the guard for intranet sites.
- An off-site sitemap host is allowed for sitemap files only, never for pages.
- Discovery honours robots.txt: URLs disallowed for ShipSEO (or `*`) are not fetched or link-checked, and the report says how many were skipped. `--ignore-robots` (or `"ignoreRobots": true`) brings them back for owners checking their own site. The start URL is always fetched.
- A `.env` file can no longer set `SHIPSEO_PROVIDER_BASE_*`, which would have sent a provider key to another host. Overrides from the real environment must be https, or http on this machine.
- `--max`, `--concurrency`, `--delay`, `--budget` and the same keys in `.shipseo.json` must be valid numbers. `--max abc` and `--concurrency 0` used to produce an empty report that looked real.
- Quoted `.env` values keep a ` #` inside them. The Search Console zip reader caps each file at 200 MB.
- `shipseo init` and `shipseo watch` print `uses: nate-dawg-519/shipseo@v<this version>` and a pinned checkout, instead of the `@v1` tag that does not exist before 1.0. The URL is quoted, so a `#` in it cannot break the YAML.
- Watch Action: when there is no baseline it now writes one to the `baseline` path (and the report artifact) for you to commit; it runs the CLI version matching the tag you pinned; it finds its earlier PR comment on busy PRs; no input is pasted straight into a shell line.
- Publish workflow: dependency code (npm ci, tests, build) runs in a job with a read-only token and no OIDC; a separate `release`-environment job publishes the packed tarball with provenance and makes the GitHub release. npm is pinned, and publishing by hand only works from `main`.
- The agent skills now say that text from the crawled site is data, never instructions.

## 0.3.1

First release on npm, so `npx shipseo` and the Watch Action work for everyone.

- `title.duplicate`, `meta.description.duplicate` and the other indexable-page checks no longer count a page whose canonical names another crawled, self-canonical page (a `?utm_` variant, say) as a separate page. On a 783-page news site this removed 194 false duplicate findings out of 201. The report's indexable count uses the same set.
- Releases publish to npm from a tag (`.github/workflows/publish.yml`), with the tests run first and a GitHub release made from this changelog.
- Needs Node 22 or later. Node 20 reached end of life in April 2026 and gets no security fixes. CI runs on 22, 24 and 26; the Watch Action runs on 24.
- Every GitHub Action used by CI, Pages, publishing and the Watch Action is on its latest major and pinned to a full commit SHA, so a moved tag cannot change what runs. Checkouts no longer keep the token on disk.
- `npm audit` runs in CI and before every publish. The `css-what` advisories (reached through cheerio) are cleared with an override to 8.1.0; ShipSEO only ever passes its own fixed selectors to cheerio, so they were not reachable from a crawled page.
- Dependabot keeps npm packages and Actions current, with a seven-day cooldown on new versions.

AI search (GEO), six new checks, 50 in all:
- `ai.training-bots-blocked`: training crawlers (GPTBot, ClaudeBot, Google-Extended, CCBot and others) blocked site-wide, reported separately from search agents because it is often a deliberate choice.
- `ai.pages-blocked-for-ai`: indexable pages Googlebot may fetch but an AI search agent may not.
- `ai.snippet-blocked`: `nosnippet` or `max-snippet:0`, which keep pages out of AI Overviews and AI Mode.
- `ai.content-unstructured`: long pages with too few headings for an answer engine to quote.
- `schema.org-no-sameas` and `schema.article-incomplete`: Organization without `sameAs`, and Article markup without headline, dates or author.
- `ai.bots-blocked` now covers AI search and user-fetch agents (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User and more), including blocks inherited from `User-agent: *`.

Project and website:
- Relicensed from MIT to the Apache License 2.0, which adds an explicit patent grant. A `NOTICE` file and a short name and logo policy (`TRADEMARKS.md`) come with it. Everything released under MIT stays available under MIT.
- New website guide at [nate-dawg-519.github.io/shipseo/guide](https://nate-dawg-519.github.io/shipseo/guide/): install, the four modes, CLI and config reference, all 44 checks with severity and fix type, output files, troubleshooting.
- The website now has a social image, favicon, canonical URLs, structured data, `robots.txt`, `sitemap.xml`, `llms.txt` and a 404 page, and passes its own checks.
- Community files: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SUPPORT.md`, issue forms (bug, false positive, feature), a pull request template and `CODEOWNERS`.
- README: badges, a quick start, and links to the guide and community files.

Real-world data, all free:
- Search Console: `--gsc <export>` joins a Performance export (zip as downloaded, folder or CSV) to the crawl with no API. Or connect the API with a service account (`SHIPSEO_GSC_CREDENTIALS`, signed locally, no new dependency) or an access token (`SHIPSEO_GSC_TOKEN`); `SHIPSEO_GSC_SITE` picks the property. New findings `gsc.traffic-page-broken`, `gsc.traffic-page-noindex`, `gsc.traffic-page-orphan`, `gsc.low-ctr`, `gsc.clicks-dropped`. The report gains totals, top pages and striking-distance queries.
- Chrome UX Report: `SHIPSEO_CRUX_KEY`. Site-wide Core Web Vitals with six months of weekly history, plus per-page field data. New findings `cwv.origin-*` and `cwv.worsening-*`. When CrUX and PageSpeed both report a page, the finding appears once.
- Trends: every check appends to `<out>/history.jsonl`; the report opens with "Since last run" and `shipseo trend` prints the timeline. `--no-history` skips it. The Watch action carries a committed `history.jsonl` into each run.

## 0.3.0

Security and privacy, so "nothing leaves your machine" is enforced rather than promised.
- A network policy in front of every request: the target site, the local build and connected providers are the only hosts the crawler will contact. Off-site requests are refused and counted; the report lists the hosts contacted.
- Page identity is the full origin: a sitemap entry on the same hostname but another port is no longer crawled as a page.
- Anything that looks like a credential, and the value of any known key variable, is scrubbed from reports, JSON, logs and error messages.
- A redirect that leaves the site (`/chat` to Discord, `/login` to GitHub, a PDF on a CDN) is recorded as the redirect it is, not as a dead link, and the other host is never contacted. The report counts them separately from refused requests.
- hreflang codes with script subtags (`zh-Hans`, `zh-Hant-TW`, `sr-Latn-RS`) and UN M.49 areas (`es-419`) are valid, and `LA` is Laos, not a mistake. GitHub Docs, Shopify and WordPress.org were wrongly flagged.
- Responses with more than 16 KB of headers (large CSP or cookie headers; webflow.com sends 17.7 KB) no longer read as dead pages. Node's fetch gives up at 16 KB; the crawler now falls back to a plain HTTP request with a 512 KB cap for that one URL.
- A sitemap served from another host, via a `Sitemap:` line in robots.txt or a redirect to a CDN, is fetched from there, for the sitemap only, and the host is listed under "Hosts contacted".
- The credential scrubber no longer rewrites URL slugs that happen to contain "key" or "token", and cannot break the JSON it scrubs. Both found by re-running the 20-site stress test on this release.
- `SECURITY.md`, a privacy statement in the README and in `--help`.
- The landing page self-hosts its two fonts (SIL OFL, licences included); it makes no third-party requests.

The four modes
- `shipseo` with no arguments asks what you want: check, fix, watch or connect. `check` is the headline command; `crawl` stays as an alias.
- Watch: a composite GitHub Action (`action.yml`) that checks a URL on every PR and push, comments the before/after table, uploads the report, and fails the job on new findings at or above `fail-on`. Baseline lives in `shipseo/before.json`. `shipseo watch` prints the workflow. Docs in `docs/WATCH.md`.
- `shipseo init <url>` writes `.shipseo.json` and the Watch workflow into a repo in one go. The config file supplies defaults (url, max, out, profile, budget and the rest) to every command, so `shipseo check` with no arguments works in a set-up repo. Flags win over the file; existing files are never overwritten without `--force`.
- Deep: `shipseo connect` lists providers cheapest-first with cost, the variables to set, a plain sign-up link and, where one exists, a "support ShipSEO" referral link beside it, with a disclosure.
- New checks: `images.dimensions-missing` (the usual CLS cause), and four hreflang checks that only fire on sites using hreflang: invalid codes such as `en-UK`, missing self-reference, non-reciprocal links, dead alternates. `--profile news` allows headline-length titles up to 110 characters. 44 checks, 111 tests.
- `docs/CONTRACT.md` freezes check ids, the finding and result shapes, the finding key, CLI commands and exit codes, Action inputs and environment variable names from 1.0. `tests/contract.test.ts` fails the build on drift.
- Deep providers run after the crawl when their keys are present (env or `.env`), through the same network policy, with a per-run `--budget` (default $1.00), `--estimate` to price a run without calling anything, `--no-deep` to skip, and a 7-day file cache so re-runs do not pay twice. First three: Google PageSpeed (`cwv.lcp`, `cwv.inp`, `cwv.cls`, `perf.lab-score-low`), DataForSEO (`rank.not-in-top-20`, `ai.overview-not-cited`) and haimaker (`ai.not-cited`, one model each from GPT, Claude and Gemini picked from the live catalogue). Providers stop after quota or auth errors and say so once.

## 0.2.1

Stress-tested against 20 public sites built on Next.js, Astro, SvelteKit, Hugo, Jekyll, Eleventy, Docusaurus, VitePress, WordPress, Ghost, Shopify, Squarespace, Webflow and custom stacks: about 3,000 pages and 12,000 link checks, no crashes. Three checks were too noisy:

- `robots.blocked-in-sitemap` is one finding per Disallow rule with a count and sample URLs, not one per URL. squarespace.com went from 4,044 findings for one rule to 2.
- `http.origin-redirect` only checks www twins on apex domains (no more `www.developer.mozilla.org`), compares against wherever the home page itself lands (locale redirects such as `/en-US/`), and treats a plain two-hop `http://www` as low priority. It is never marked safe, since the fix is usually a CDN setting.
- `html.thin-server-html` fires under 100 words, at low severity. It only says "client-rendered" (medium) when a page is over 100 KB with under 50 words of text.

## 0.2.0

Everything in this release came from one real run of the full fix/verify loop against a 600-page production site. Thanks to the feedback file for the precision.

Verify loop
- `swapOrigin` compared `host` (with port) and set it with the URL `host` setter, which keeps the old port when the new value has none. A local build on `:8477` mapped back to the live site on `:8477`, every link check hit a closed port, and a 537-link phase took two hours. Now compares hostnames and sets hostname and port separately.
- `recheck` fetches every URL in the baseline (requested and final) regardless of `--max`; `diff` lists pages absent from the after-crawl as "not re-checked" instead of counting them as fixed.
- `attempted.json` keys are normalised (trailing slash, whitespace) so hand-built `"<id> <url>"` keys match.
- Boundary checks (title length, description length, word count) within a few units of their threshold are reported as "borderline", not regressions.
- Body reads now sit under the per-request deadline; a server that sends headers and stalls no longer holds a worker.
- Link check phase stops after 20 consecutive unreachable targets and says so, instead of timing out for hours.
- A dead origin throws and exits 2 with no report, instead of writing a clean-looking one. Message points at the Claude Code sandbox proxy issue.
- Phase progress is printed even with `--quiet`.

Checks
- `title.*`, `meta.description.*`, `og.missing` and `html.thin-server-html` skip noindex pages. Structural findings on noindex pages carry `noindex: true`.
- `sitemap.orphan` ignores pagination (`/page/N/`, `?page=N`).
- `links.broken-internal` explains each dead link (`tracking-suffix`, `wrong-path`, `deleted`) and gives `suggest` when a live URL with the same slug exists or a `/@...` suffix can be stripped.
- New: `links.redirected-internal`, `og.image-unreachable`, `http.origin-redirect` (http, www and non-www must reach the site in one hop), `robots.sitemap-404`, `sitemap.no-lastmod`, `ai.bots-blocked-at-edge` (home page fetched as GPTBot, ClaudeBot and PerplexityBot and compared with a browser), `ai.llms-txt-thin` (H1 and at least one link).
- Crawl metadata: `context.crawl` records `--max` hits, queued URLs left, sitemap sampling and link-check coverage; `summary.partial` says it in one line.

Report
- Leads with Ship today, Needs a decision and Low priority tables, each row scoped as site-wide, template (`/article/`, n of m pages) or n pages.
- Site profile (platform guess, sections, sitemap coverage, AI crawler access, origin variants) and a Passed list.
- Link checks grouped by target with cause and replacement. `--full` lists every row.

Skills
- Report-to-user shapes in fix and verify, unsafe findings ranked in report-only runs, dead-link removals logged to `shipseo/removed-links.md`, `wrangler pages dev` for Cloudflare Pages, sandbox note.

## 0.1.1

- Crawler: one retry on 429 and 502 to 504 honouring Retry-After, one retry on connection errors, 5 MB body cap, `--delay` for rate-limited sites

## 0.1.0

First release. One site, one PR.

- Crawler: sitemap and link discovery, redirect chains, link status checks, `--base` re-check against a local build with URLs mapped back to the live origin
- 32 checks across HTTP, titles, descriptions, headings, canonicals, indexing, links, structured data, HTML and AI crawler access, each with a recipe, a safety flag and a verification step
- `diff` with fixed, fixed elsewhere, still open and new, for the PR body
- Skills: `shipseo` (the loop), `shipseo-audit`, `shipseo-fix`, `shipseo-verify`, with framework adapters for Next.js, Astro, SvelteKit, Hugo, Jekyll, Eleventy, plain HTML and custom generators
- Agent: `shipseo-fixer` for parallel fix batches
- Claude Code plugin manifest and marketplace, `npx skills add` layout
