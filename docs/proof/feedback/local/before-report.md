# ShipSEO report: https://smith-plumbing.example

Crawled 5 pages (3 indexable) on 20 December 2026.

**13 findings.** 8 can be fixed safely today, 5 need a decision.

## Site

- Platform: not detected
- Sections crawled: /(top level) 3, / 1
- Sitemap: 4 URLs, with lastmod; 3 of 3 crawled indexable pages are listed
- robots.txt: 1 group, 1 Sitemap line
- AI crawlers: search agents allowed in robots.txt, training crawlers allowed, allowed at the edge; llms.txt missing
- Hosts contacted: smith-plumbing.example; nothing off-site

## Deep checks

Budget $1.00. Your keys, your spend; nothing was sent anywhere except to the providers below.

| Provider | Ran | Requests | Spent | Findings | Notes |
|---|---|---:|---:|---:|---|
| gsc | yes | 0 | free | 1 |  |

## Search: Google Search Console

From your Performance export: **496 clicks**, 13200 impressions, 3.8% click-through, average position 4.3. 3 pages earned at least one click.

| Top page | Clicks | Impressions | CTR | Position |
|---|---:|---:|---:|---:|
| `/` | 410 | 9800 | 4.2% | 3.2 |
| `/contact/` | 64 | 2100 | 3.0% | 6.4 |
| `/about/` | 22 | 1300 | 1.7% | 9.1 |

## By cause

Read top to bottom. The first group is usually short, and nothing else matters for a page until it is fixed. Within each group, worst first; among equally serious checks, the ones touching the pages that earn the most search traffic come first. "Protect" is traffic the pages already earn; "untapped" is pages that earn nothing yet, which a blocker may be the reason for.

### 1. Stops pages being found or indexed (3 checks)

Search engines or AI assistants cannot reach, read or index these pages. Nothing else matters for a page until this is fixed.

| Check | Severity | Scope | Search traffic on affected pages |
|---|---|---|---|
| `robots.noindex-conflict` | high | 2 pages | protect: 496 clicks, 13200 impressions (whole site) |
| `links.broken-internal` | high | 1 page | protect: 22 clicks, 1300 impressions |
| `http.not-200` | high | 1 page | untapped: no search traffic yet |

### 2. Mixed or wrong signals (2 checks)

Search engines can reach the pages but get told different things: which URL is the real one, which language is which, where pages moved. They pick for you, often wrongly.

| Check | Severity | Scope | Search traffic on affected pages |
|---|---|---|---|
| `robots.noindex-in-sitemap` | critical | 1 page | untapped: no search traffic yet on 1 page |
| `sitemap.lastmod-format` | low | 1 page | protect: 496 clicks, 13200 impressions (whole site) |

### 3. How you show up in results (5 checks)

The pages are indexed. These decide what people see: the title, the snippet, the rich result, the card when the page is shared.

| Check | Severity | Scope | Search traffic on affected pages |
|---|---|---|---|
| `meta.description.missing` | medium | 1 page | protect: 64 clicks, 2100 impressions |
| `ai.llms-txt-missing` | low | 1 page | protect: 496 clicks, 13200 impressions (whole site) |
| `gsc.low-ctr` | low | 1 page | protect: 410 clicks, 9800 impressions |
| `schema.home-missing-org` | low | 1 page | protect: 410 clicks, 9800 impressions |
| `schema.page-missing` | low | 2 pages | protect: 86 clicks, 3400 impressions |

### 4. Housekeeping (1 check)

Worth tidying when you are in there anyway. Rarely moves anything on its own.

| Check | Severity | Scope | Search traffic on affected pages |
|---|---|---|---|
| `images.dimensions-missing` | low | 1 page | protect: 410 clicks, 9800 impressions |

**Untapped potential.** `robots.noindex-in-sitemap` (1 page) sits on pages that earn no clicks in Search Console. That can be the result of the problem itself, so these are traffic to unlock, not pages to ignore. Protect what already earns; unlock what is held back.

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `links.broken-internal` | high | 1 page | Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed. |
| `sitemap.lastmod-format` | low | 1 page | Write <lastmod> as a date (2026-12-20) or a full date and time with a time zone (2026-12-20T09:30:00+00:00 or 2026-12-20T09:30:00Z). A time with no time zone, or a space instead of the T, is not valid. |
| `meta.description.missing` | medium | 1 page | Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords. |
| `ai.llms-txt-missing` | low | 1 page | Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap. |
| `schema.home-missing-org` | low | 1 page | Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links. |
| `schema.page-missing` | low | 2 pages | Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner. |
| `images.dimensions-missing` | low | 1 page | Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS). |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `robots.noindex-conflict` | high | 2 pages | Move each Noindex rule to a robots meta tag or an X-Robots-Tag header on the pages themselves, then delete the Noindex lines from robots.txt. |
| `http.not-200` | high | 1 page | Fix or remove the internal links pointing here. If the page moved, add a 301. |
| `robots.noindex-in-sitemap` | critical | 1 page | If the page should rank, remove the noindex. If it should not, remove it from the sitemap. Never both. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `gsc.low-ctr` | low | 1 page | Rewrite the title and meta description to answer the query people see it for. Check the page's top queries in Search Console first; a rich result or AI Overview above it can also explain low CTR. |

## Passed

43 of 58 checks found nothing:

- http, www and non-www all reach the site in one hop
- No redirect chains
- Internal links use one scheme and host
- Every indexable page has a title
- Titles are unique
- Titles are 10 to 70 characters
- No generic titles
- Descriptions are unique
- Descriptions are 50 to 160 characters
- Every page has an h1
- One h1 per page
- Every page has a canonical
- Canonicals are absolute
- No canonical loops or conflicts
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap present
- Sitemap is valid XML
- Sitemap carries lastmod
- No curly quotes in the sitemap
- Every indexable page is in the sitemap
- No internal links through redirects
- All JSON-LD parses
- All JSON-LD has @context
- Pages with a price and a buy or book action have Product, Offer or Service markup
- Open Graph tags present
- og:image URLs resolve
- html lang set
- Viewport meta present
- Indexable pages have substantive server HTML
- Images have alt text
- hreflang codes are valid
- hreflang sets include the page itself
- hreflang links are reciprocal
- hreflang alternates resolve
- AI search agents allowed in robots.txt
- AI crawlers not blocked at the edge
- AI training crawlers allowed in robots.txt
- AI search agents may fetch every page Google may
- No nosnippet keeping pages out of AI Overviews
- Long pages are split into sections
- llms.txt has an H1 and links

Nothing to check for 5 more, because the site has none of what they look at:

- Home Organization lists its other profiles (sameAs)
- Articles carry headline, dates and author
- Products carry name, image and an Offer with price, currency and stock
- Local businesses carry name, address, phone and opening hours
- Services say what, by whom and where

## Counts

| Severity | Findings |
|---|---:|
| critical | 1 |
| high | 4 |
| medium | 1 |
| low | 7 |

## Details

### `robots.noindex-conflict` (high, 2, 2 pages)

**Fix:** Move each Noindex rule to a robots meta tag or an X-Robots-Tag header on the pages themselves, then delete the Noindex lines from robots.txt.

**Verify:** Re-crawl: robots.txt has no Noindex lines and the pages carry noindex themselves

- `/robots.txt`: robots.txt has 1 Noindex line (Noindex: /quote/). Google has ignored these since September 2019, so those pages can still be indexed
- `/services/` (noindex): Signals disagree: robots meta tag says "index, follow", X-Robots-Tag header says "noindex". The X-Robots-Tag header wins, because Google follows the stricter signal, so this page is not indexed, although the sitemap lists it. If the noindex is deliberate, make the others say so too

### `links.broken-internal` (high, 1, 1 page)

**Fix:** Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed.

**Verify:** Re-crawl: every internal link on the page returns 200 (or a single 301 to a 200)

By target (1 distinct URLs explain 1 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/old-prices/` | 404 | deleted |  | 1 |

- `/about/`: 1 internal link return 4xx/5xx, e.g. https://smith-plumbing.example/old-prices/ (404)

### `http.not-200` (high, 1, 1 page)

**Fix:** Fix or remove the internal links pointing here. If the page moved, add a 301.

**Verify:** Re-crawl: URL returns 200, or is absent from the sitemap and no internal link points to it

- `/old-prices/`: Returns 404 and is linked internally

### `robots.noindex-in-sitemap` (critical, 1, 1 page)

**Fix:** If the page should rank, remove the noindex. If it should not, remove it from the sitemap. Never both.

**Verify:** Re-crawl: page is either indexable or absent from the sitemap

- `/services/` (noindex): Listed in the sitemap but carries noindex (noindex)

### `sitemap.lastmod-format` (low, 1, 1 page)

**Fix:** Write <lastmod> as a date (2026-12-20) or a full date and time with a time zone (2026-12-20T09:30:00+00:00 or 2026-12-20T09:30:00Z). A time with no time zone, or a space instead of the T, is not valid.

**Verify:** Re-crawl: every <lastmod> matches W3C Datetime

- `/sitemap.xml`: Every <lastmod> values are not in W3C Datetime format, e.g. "2026-12-01T09:00:00". Search engines ignore a lastmod they cannot read.

### `meta.description.missing` (medium, 1, 1 page)

**Fix:** Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords.

**Verify:** Re-crawl: meta description present, 50 to 160 characters, unique across indexable pages

- `/contact/`: No meta description

### `ai.llms-txt-missing` (low, 1, 1 page)

**Fix:** Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.

**Verify:** Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page

- `/llms.txt`: No /llms.txt (404)

### `gsc.low-ctr` (low, 1, 1 page)

**Fix:** Rewrite the title and meta description to answer the query people see it for. Check the page's top queries in Search Console first; a rich result or AI Overview above it can also explain low CTR.

**Verify:** Re-check in Search Console 28 days after the change: CTR up at a similar position

- `/`: 4.2% click-through at average position 3.2 from 9800 impressions; a plain result there usually gets about 10% (rough benchmark). Title: "Smith Plumbing: family plumbers in Leeds since 1998"

### `schema.home-missing-org` (low, 1, 1 page)

**Fix:** Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.

**Verify:** Re-crawl: home page JSON-LD includes Organization or WebSite

- `/`: Home page has no Organization or WebSite structured data

### `schema.page-missing` (low, 2, 2 pages)

**Fix:** Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner.

**Verify:** Re-crawl: the page has at least one JSON-LD block

- `/about/`: Indexable page has no structured data at all
- `/contact/`: Indexable page has no structured data at all

### `images.dimensions-missing` (low, 1, 1 page)

**Fix:** Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS).

**Verify:** Re-crawl: every <img> has width and height or an aspect-ratio

- `/`: 1 of 1 images have no width and height, e.g. /van.jpg
