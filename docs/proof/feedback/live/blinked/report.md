# ShipSEO report: https://blinkedpuzzles.com

Crawled 125 pages (124 indexable) in 2.0s on 2026-12-20 13:56 UTC.

**145 findings.** 123 can be fixed safely today, 22 need a decision.

## Site

- Platform: not detected
- Sections crawled: /play/ 98, /daily/ 18, /(top level) 8, / 1
- Sitemap: 124 URLs, with lastmod; 124 of 124 crawled indexable pages are listed
- robots.txt: 1 group, 1 Sitemap line
- AI crawlers: search agents allowed in robots.txt, training crawlers allowed, allowed at the edge; llms.txt present (102 links)
- Origin variants (http, www): 1 of 3 need a redirect fix
- Internal link targets checked: 113 of 113
- Hosts contacted: blinkedpuzzles.com; nothing off-site

Deeper checks are available, most of them free: real-user Core Web Vitals and their trend (Chrome UX Report), your own clicks and queries joined to this crawl (Search Console, or just pass an export with `--gsc`), rankings and AI search citations. Run `shipseo connect`.

## By cause

Read top to bottom. The first group is usually short, and nothing else matters for a page until it is fixed. Add a Search Console export with `--gsc` to rank each group by the traffic the affected pages earn.

### 1. Stops pages being found or indexed (1 check)

Search engines or AI assistants cannot reach, read or index these pages. Nothing else matters for a page until this is fixed.

| Check | Severity | Scope |
|---|---|---|
| `html.thin-server-html` | low | template: /daily/ (18 of 18 pages) |

### 2. Mixed or wrong signals (1 check)

Search engines can reach the pages but get told different things: which URL is the real one, which language is which, where pages moved. They pick for you, often wrongly.

| Check | Severity | Scope |
|---|---|---|
| `http.origin-redirect` | low | 1 page |

### 3. How you show up in results (1 check)

The pages are indexed. These decide what people see: the title, the snippet, the rich result, the card when the page is shared.

| Check | Severity | Scope |
|---|---|---|
| `schema.page-missing` | low | site-wide (123 of 125 pages) |

### 4. Housekeeping (2 checks)

Worth tidying when you are in there anyway. Rarely moves anything on its own.

| Check | Severity | Scope |
|---|---|---|
| `meta.description.length` | low | 1 page |
| `title.length` | low | 1 page |

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `schema.page-missing` | low | site-wide (123 of 125 pages) | Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner. |

## Needs a decision

Nothing here.

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `html.thin-server-html` | low | template: /daily/ (18 of 18 pages) | Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex. |
| `http.origin-redirect` | low | 1 page | Redirect http://www.blinkedpuzzles.com/ straight to https://blinkedpuzzles.com/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |
| `meta.description.length` | low | 1 page | Trim to 155 characters, front-loading the value. |
| `title.length` | low | 1 page | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |

## Passed

49 of 58 checks found nothing:

- Every sitemap and linked URL returns 200
- No redirect chains
- Internal links use one scheme and host
- Every indexable page has a title
- Titles are unique
- No generic titles
- Every indexable page has a meta description
- Descriptions are unique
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
- Home page has Organization or WebSite schema
- Home Organization lists its other profiles (sameAs)
- Pages with a price and a buy or book action have Product, Offer or Service markup
- Open Graph tags present
- og:image URLs resolve
- html lang set
- Viewport meta present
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
- llms.txt present
- llms.txt has an H1 and links

Nothing to check for 4 more, because the site has none of what they look at:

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
| low | 145 |

## Details

### `html.thin-server-html` (low, 19, template: /daily/ (18 of 18 pages))

**Fix:** Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/arcade/`: Only 63 words of text in server HTML
- `/daily/2026-12-02/`: Only 19 words of text in server HTML
- `/daily/2026-12-03/`: Only 23 words of text in server HTML
- `/daily/2026-12-04/`: Only 23 words of text in server HTML
- `/daily/2026-12-05/`: Only 20 words of text in server HTML
- `/daily/2026-12-06/`: Only 21 words of text in server HTML
- `/daily/2026-12-07/`: Only 20 words of text in server HTML
- `/daily/2026-12-08/`: Only 20 words of text in server HTML
- `/daily/2026-12-09/`: Only 23 words of text in server HTML
- `/daily/2026-12-10/`: Only 25 words of text in server HTML
- `/daily/2026-12-11/`: Only 20 words of text in server HTML
- `/daily/2026-12-12/`: Only 25 words of text in server HTML
- `/daily/2026-12-13/`: Only 21 words of text in server HTML
- `/daily/2026-12-14/`: Only 20 words of text in server HTML
- `/daily/2026-12-15/`: Only 22 words of text in server HTML
- `/daily/2026-12-16/`: Only 21 words of text in server HTML
- `/daily/2026-12-17/`: Only 22 words of text in server HTML
- `/daily/2026-12-18/`: Only 21 words of text in server HTML
- `/daily/2026-12-19/`: Only 21 words of text in server HTML

### `http.origin-redirect` (low, 1, 1 page)

**Fix:** Redirect http://www.blinkedpuzzles.com/ straight to https://blinkedpuzzles.com/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://www.blinkedpuzzles.com/`: http://www.blinkedpuzzles.com/ takes 2 hops to reach https://blinkedpuzzles.com/

### `schema.page-missing` (low, 123, site-wide (123 of 125 pages))

**Fix:** Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner.

**Verify:** Re-crawl: the page has at least one JSON-LD block

- `/arcade/`: Indexable page has no structured data at all
- `/brain/`: Indexable page has no structured data at all
- `/contact/`: Indexable page has no structured data at all
- `/daily/`: Indexable page has no structured data at all
- `/daily/2026-12-02/`: Indexable page has no structured data at all
- `/daily/2026-12-03/`: Indexable page has no structured data at all
- `/daily/2026-12-04/`: Indexable page has no structured data at all
- `/daily/2026-12-05/`: Indexable page has no structured data at all
- `/daily/2026-12-06/`: Indexable page has no structured data at all
- `/daily/2026-12-07/`: Indexable page has no structured data at all
- `/daily/2026-12-08/`: Indexable page has no structured data at all
- `/daily/2026-12-09/`: Indexable page has no structured data at all
- `/daily/2026-12-10/`: Indexable page has no structured data at all
- `/daily/2026-12-11/`: Indexable page has no structured data at all
- `/daily/2026-12-12/`: Indexable page has no structured data at all
- `/daily/2026-12-13/`: Indexable page has no structured data at all
- `/daily/2026-12-14/`: Indexable page has no structured data at all
- `/daily/2026-12-15/`: Indexable page has no structured data at all
- `/daily/2026-12-16/`: Indexable page has no structured data at all
- `/daily/2026-12-17/`: Indexable page has no structured data at all
- `/daily/2026-12-18/`: Indexable page has no structured data at all
- `/daily/2026-12-19/`: Indexable page has no structured data at all
- `/how-it-works/`: Indexable page has no structured data at all
- `/play/a-or-b/`: Indexable page has no structured data at all
- `/play/alphabet-dash/`: Indexable page has no structured data at all
- and 98 more (run with --full)

### `meta.description.length` (low, 1, 1 page)

**Fix:** Trim to 155 characters, front-loading the value.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/brain/`: Meta description is 166 characters

### `title.length` (low, 1, 1 page)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/daily/2026-12-12/`: Title is 80 characters: "Which marble ends up closest to the middle? Closest Wins No. 1 · Blinked Puzzles"
