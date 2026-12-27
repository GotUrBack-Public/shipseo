# ShipSEO report: https://futuretechnologyhq.com

Crawled 150 pages (150 indexable) in 7.9s on 2026-12-20 13:56 UTC. **Partial crawl:** crawl stopped at --max 150 with 140 queued URLs left; sampled 150 of 477 sitemap URLs.

**1 findings.** 0 can be fixed safely today, 1 need a decision.

## Site

- Platform: not detected
- Sections crawled: /article/ 132, /(top level) 11, /topic/ 3, /tools/ 2, / 1, /newsletter/ 1
- Sitemap: 477 URLs, with lastmod; 150 of 150 crawled indexable pages are listed
- robots.txt: 2 groups, 2 Sitemap lines
- AI crawlers: search agents allowed in robots.txt, training crawlers allowed, allowed at the edge; llms.txt present (70 links)
- Origin variants (http, www): all reach the site in one hop
- Skipped because robots.txt disallows them: 1 URL (use --ignore-robots on your own site to include them)
- Internal link targets checked: 483 of 483
- Hosts contacted: futuretechnologyhq.com; nothing off-site

Deeper checks are available, most of them free: real-user Core Web Vitals and their trend (Chrome UX Report), your own clicks and queries joined to this crawl (Search Console, or just pass an export with `--gsc`), rankings and AI search citations. Run `shipseo connect`.

## By cause

Read top to bottom. The first group is usually short, and nothing else matters for a page until it is fixed. Add a Search Console export with `--gsc` to rank each group by the traffic the affected pages earn.

### 1. Stops pages being found or indexed (1 check)

Search engines or AI assistants cannot reach, read or index these pages. Nothing else matters for a page until this is fixed.

| Check | Severity | Scope |
|---|---|---|
| `html.thin-server-html` | low | 1 page |

## Ship today

Nothing here.

## Needs a decision

Nothing here.

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `html.thin-server-html` | low | 1 page | Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex. |

## Passed

54 of 58 checks found nothing:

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
- Home page has Organization or WebSite schema
- Home Organization lists its other profiles (sameAs)
- Articles carry headline, dates and author
- Pages with a price and a buy or book action have Product, Offer or Service markup
- Every indexable page has structured data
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

Nothing to check for 3 more, because the site has none of what they look at:

- Products carry name, image and an Offer with price, currency and stock
- Local businesses carry name, address, phone and opening hours
- Services say what, by whom and where

## Counts

| Severity | Findings |
|---|---:|
| critical | 0 |
| high | 0 |
| medium | 0 |
| low | 1 |

## Details

### `html.thin-server-html` (low, 1, 1 page)

**Fix:** Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/advertise/`: Only 91 words of text in server HTML
