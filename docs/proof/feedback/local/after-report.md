# ShipSEO report: https://smith-plumbing.example

Crawled 4 pages (4 indexable) on 20 December 2026.

**6 findings.** 5 can be fixed safely today, 1 need a decision.

## Site

- Platform: not detected
- Sections crawled: /(top level) 3, / 1
- Sitemap: 4 URLs, with lastmod; 4 of 4 crawled indexable pages are listed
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

### 1. How you show up in results (4 checks)

The pages are indexed. These decide what people see: the title, the snippet, the rich result, the card when the page is shared.

| Check | Severity | Scope | Search traffic on affected pages |
|---|---|---|---|
| `ai.llms-txt-missing` | low | 1 page | protect: 496 clicks, 13200 impressions (whole site) |
| `gsc.low-ctr` | low | 1 page | protect: 410 clicks, 9800 impressions |
| `schema.home-missing-org` | low | 1 page | protect: 410 clicks, 9800 impressions |
| `schema.page-missing` | low | 3 pages | protect: 86 clicks, 3400 impressions; untapped: 1 page with no clicks |

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `ai.llms-txt-missing` | low | 1 page | Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap. |
| `schema.home-missing-org` | low | 1 page | Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links. |
| `schema.page-missing` | low | 3 pages | Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner. |

## Needs a decision

Nothing here.

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `gsc.low-ctr` | low | 1 page | Rewrite the title and meta description to answer the query people see it for. Check the page's top queries in Search Console first; a rich result or AI Overview above it can also explain low CTR. |

## Passed

50 of 58 checks found nothing:

- http, www and non-www all reach the site in one hop
- Every sitemap and linked URL returns 200
- No redirect chains
- Internal links use one scheme and host
- Every indexable page has a title
- Titles are unique
- Titles are 10 to 70 characters
- No generic titles
- Every indexable page has a meta description
- Descriptions are unique
- Descriptions are 50 to 160 characters
- Every page has an h1
- One h1 per page
- Every page has a canonical
- Canonicals are absolute
- No canonical loops or conflicts
- No noindex pages in the sitemap
- Robots meta tags and headers agree; no Noindex in robots.txt
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap present
- Sitemap is valid XML
- Sitemap carries lastmod
- Sitemap lastmod dates are W3C Datetime
- No curly quotes in the sitemap
- Every indexable page is in the sitemap
- No broken internal links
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
- Images declare width and height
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
| critical | 0 |
| high | 0 |
| medium | 0 |
| low | 6 |

## Details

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

### `schema.page-missing` (low, 3, 3 pages)

**Fix:** Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner.

**Verify:** Re-crawl: the page has at least one JSON-LD block

- `/about/`: Indexable page has no structured data at all
- `/contact/`: Indexable page has no structured data at all
- `/services/`: Indexable page has no structured data at all
