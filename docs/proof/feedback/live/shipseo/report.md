# ShipSEO report: https://nate-dawg-519.github.io

Crawled 4 pages (4 indexable) in 1.7s on 2026-12-20 13:56 UTC.

**3 findings.** 1 can be fixed safely today, 2 need a decision.

## Site

- Platform: not detected
- Sections crawled: /shipseo/ 3, /(top level) 1
- Sitemap: 4 URLs, with lastmod; 4 of 4 crawled indexable pages are listed
- robots.txt: not found
- AI crawlers: no robots.txt, allowed at the edge; llms.txt present (10 links)
- Origin variants (http, www): 1 of 1 need a redirect fix
- Internal link targets checked: 1 of 1
- Hosts contacted: nate-dawg-519.github.io; nothing off-site

Deeper checks are available, most of them free: real-user Core Web Vitals and their trend (Chrome UX Report), your own clicks and queries joined to this crawl (Search Console, or just pass an export with `--gsc`), rankings and AI search citations. Run `shipseo connect`.

## By cause

Read top to bottom. The first group is usually short, and nothing else matters for a page until it is fixed. Add a Search Console export with `--gsc` to rank each group by the traffic the affected pages earn.

### 1. Mixed or wrong signals (1 check)

Search engines can reach the pages but get told different things: which URL is the real one, which language is which, where pages moved. They pick for you, often wrongly.

| Check | Severity | Scope |
|---|---|---|
| `http.origin-redirect` | medium | 1 page |

### 2. How you show up in results (1 check)

The pages are indexed. These decide what people see: the title, the snippet, the rich result, the card when the page is shared.

| Check | Severity | Scope |
|---|---|---|
| `schema.page-missing` | low | 1 page |

### 3. Housekeeping (1 check)

Worth tidying when you are in there anyway. Rarely moves anything on its own.

| Check | Severity | Scope |
|---|---|---|
| `meta.description.length` | low | 1 page |

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `schema.page-missing` | low | 1 page | Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner. |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `http.origin-redirect` | medium | 1 page | Redirect http://nate-dawg-519.github.io/ straight to https://nate-dawg-519.github.io/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `meta.description.length` | low | 1 page | Trim to 155 characters, front-loading the value. |

## Passed

51 of 58 checks found nothing:

- Every sitemap and linked URL returns 200
- No redirect chains
- Internal links use one scheme and host
- Every indexable page has a title
- Titles are unique
- Titles are 10 to 70 characters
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
- Articles carry headline, dates and author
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
- llms.txt present
- llms.txt has an H1 and links

Nothing to check for 4 more, because the site has none of what they look at:

- Home Organization lists its other profiles (sameAs)
- Products carry name, image and an Offer with price, currency and stock
- Local businesses carry name, address, phone and opening hours
- Services say what, by whom and where

## Counts

| Severity | Findings |
|---|---:|
| critical | 0 |
| high | 0 |
| medium | 1 |
| low | 2 |

## Details

### `http.origin-redirect` (medium, 1, 1 page)

**Fix:** Redirect http://nate-dawg-519.github.io/ straight to https://nate-dawg-519.github.io/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://nate-dawg-519.github.io/`: http://nate-dawg-519.github.io/ lands on http://nate-dawg-519.github.io/ (404) instead of https://nate-dawg-519.github.io/

### `schema.page-missing` (low, 1, 1 page)

**Fix:** Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner.

**Verify:** Re-crawl: the page has at least one JSON-LD block

- `/shipseo/check/`: Indexable page has no structured data at all

### `meta.description.length` (low, 1, 1 page)

**Fix:** Trim to 155 characters, front-loading the value.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/shipseo/check/`: Meta description is 183 characters
