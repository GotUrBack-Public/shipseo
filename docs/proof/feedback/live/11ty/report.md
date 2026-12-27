# ShipSEO report: https://www.11ty.dev

Crawled 150 pages (149 indexable) in 8.7s on 2026-12-20 13:56 UTC. **Partial crawl:** crawl stopped at --max 150 with 74 queued URLs left; sampled 150 of 229 sitemap URLs.

**461 findings.** 319 can be fixed safely today, 142 need a decision.

## Site

- Platform: Eleventy (generator: Eleventy (Build Awesome) v4.0.0)
- Sections crawled: /docs/ 98, /blog/ 42, /(top level) 5, /imports/ 2, / 1, /authors/ 1
- Sitemap: 229 URLs, no lastmod; 149 of 149 crawled indexable pages are listed
- robots.txt: 1 group, 1 Sitemap line
- AI crawlers: search agents allowed in robots.txt, training crawlers allowed, allowed at the edge; llms.txt missing
- Origin variants (http, www): 1 of 3 need a redirect fix
- Internal link targets checked: 323 of 323
- Hosts contacted: 11ty.dev; 3 redirects left the site and were not followed

Deeper checks are available, most of them free: real-user Core Web Vitals and their trend (Chrome UX Report), your own clicks and queries joined to this crawl (Search Console, or just pass an export with `--gsc`), rankings and AI search citations. Run `shipseo connect`.

## By cause

Read top to bottom. The first group is usually short, and nothing else matters for a page until it is fixed. Add a Search Console export with `--gsc` to rank each group by the traffic the affected pages earn.

### 1. Stops pages being found or indexed (2 checks)

Search engines or AI assistants cannot reach, read or index these pages. Nothing else matters for a page until this is fixed.

| Check | Severity | Scope |
|---|---|---|
| `links.broken-internal` | high | 1 page |
| `html.thin-server-html` | low | 2 pages |

### 2. Mixed or wrong signals (7 checks)

Search engines can reach the pages but get told different things: which URL is the real one, which language is which, where pages moved. They pick for you, often wrongly.

| Check | Severity | Scope |
|---|---|---|
| `title.duplicate` | high | 7 pages |
| `canonical.missing` | medium | site-wide (149 of 149 pages) |
| `meta.description.duplicate` | medium | 7 pages |
| `http.mixed-host` | medium | 2 pages |
| `links.redirected-internal` | low | 3 pages |
| `html.lang-missing` | low | 2 pages |
| `http.origin-redirect` | low | 1 page |

### 3. How you show up in results (9 checks)

The pages are indexed. These decide what people see: the title, the snippet, the rich result, the card when the page is shared.

| Check | Severity | Scope |
|---|---|---|
| `title.missing` | high | 2 pages |
| `h1.missing` | medium | 3 pages |
| `html.viewport-missing` | medium | 2 pages |
| `meta.description.missing` | medium | 2 pages |
| `schema.page-missing` | low | site-wide (148 of 149 pages) |
| `ai.content-unstructured` | low | 4 pages |
| `og.missing` | low | 2 pages |
| `ai.llms-txt-missing` | low | 1 page |
| `schema.home-missing-org` | low | 1 page |

### 4. Housekeeping (3 checks)

Worth tidying when you are in there anyway. Rarely moves anything on its own.

| Check | Severity | Scope |
|---|---|---|
| `meta.description.length` | low | 116 pages |
| `title.length` | low | 5 pages |
| `sitemap.no-lastmod` | low | 1 page |

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `links.broken-internal` | high | 1 page | Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed. |
| `canonical.missing` | medium | site-wide (149 of 149 pages) | Add <link rel="canonical" href="https://www.11ty.dev/"> (absolute, self-referencing). |
| `http.mixed-host` | medium | 2 pages | Rewrite internal links to use https://www.11ty.dev (or root-relative paths) so every link resolves without a redirect. |
| `links.redirected-internal` | low | 3 pages | Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links. |
| `html.lang-missing` | low | 2 pages | Add lang to the <html> element, e.g. <html lang="en-GB">. |
| `title.missing` | high | 2 pages | Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1. |
| `h1.missing` | medium | 3 pages | Add one <h1> that states the page topic. Usually the visible page heading should become the h1. |
| `html.viewport-missing` | medium | 2 pages | Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>. |
| `meta.description.missing` | medium | 2 pages | Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords. |
| `schema.page-missing` | low | site-wide (148 of 149 pages) | Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner. |
| `og.missing` | low | 2 pages | Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL). |
| `ai.llms-txt-missing` | low | 1 page | Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap. |
| `schema.home-missing-org` | low | 1 page | Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links. |
| `sitemap.no-lastmod` | low | 1 page | Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it. |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `title.duplicate` | high | 7 pages | Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead. |
| `meta.description.duplicate` | medium | 7 pages | Write a description specific to this page's content. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `html.thin-server-html` | low | 2 pages | Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex. |
| `http.origin-redirect` | low | 1 page | Redirect http://11ty.dev/ straight to https://www.11ty.dev/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |
| `ai.content-unstructured` | low | 4 pages | Break the page into sections with h2 or h3 headings that name the question each section answers, and open each section with a one or two sentence direct answer before the detail. Do not change the meaning of the copy. |
| `meta.description.length` | low | 116 pages | Expand to 120 to 155 characters with a concrete benefit. |
| `title.length` | low | 5 pages | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |

## Passed

32 of 58 checks found nothing:

- Every sitemap and linked URL returns 200
- No redirect chains
- No generic titles
- One h1 per page
- Canonicals are absolute
- No canonical loops or conflicts
- No noindex pages in the sitemap
- Robots meta tags and headers agree; no Noindex in robots.txt
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap present
- Sitemap is valid XML
- Sitemap lastmod dates are W3C Datetime
- No curly quotes in the sitemap
- Every indexable page is in the sitemap
- All JSON-LD parses
- All JSON-LD has @context
- Pages with a price and a buy or book action have Product, Offer or Service markup
- og:image URLs resolve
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
| high | 10 |
| medium | 165 |
| low | 286 |

## Details

### `links.broken-internal` (high, 1, 1 page)

**Fix:** Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed.

**Verify:** Re-crawl: every internal link on the page returns 200 (or a single 301 to a 200)

By target (1 distinct URLs explain 1 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/docs/plugins/community/docs/plugins/image/` | 404 | wrong-path | `/docs/plugins/image/` | 1 |

- `/docs/plugins/community/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/docs/plugins/community/docs/plugins/image/ (404) (exists at https://www.11ty.dev/docs/plugins/image/); 1 of 1 have an obvious replacement

### `html.thin-server-html` (low, 2, 2 pages)

**Fix:** Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/imports/facepile.html`: Only 63 words of text in server HTML
- `/imports/logo-cloud.html`: Only 80 words of text in server HTML

### `title.duplicate` (high, 7, 7 pages)

**Fix:** Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead.

**Verify:** Re-crawl: no other indexable page carries the same title

- `/authors/madrilene/`: Title "Eleventy — Eleventy" is shared by 3 indexable pages
- `/docs/i18n/`: Title "Internationalization (i18n) — Eleventy" is shared by 2 indexable pages
- `/docs/local-installation/`: Title "Eleventy Documentation — Eleventy" is shared by 2 indexable pages
- `/docs/plugins/i18n/`: Title "Internationalization (i18n) — Eleventy" is shared by 2 indexable pages
- `/docs/supporters/`: Title "Eleventy Documentation — Eleventy" is shared by 2 indexable pages
- `/mascot/`: Title "Eleventy — Eleventy" is shared by 3 indexable pages
- `/super-professional-business-network/`: Title "Eleventy — Eleventy" is shared by 3 indexable pages

### `canonical.missing` (medium, 149, site-wide (149 of 149 pages))

**Fix:** Add <link rel="canonical" href="https://www.11ty.dev/"> (absolute, self-referencing).

**Verify:** Re-crawl: canonical present and absolute

- `/`: No rel=canonical link, and the site links to URLs with query strings
- `/authors/madrilene/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/11ties/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/11ty-conf-final-week/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/awesome-possum/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/bbv8/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/build-awesome-pro/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/build-awesome/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/cloudcannon/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/community-survey-results/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/conference/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/dependency-watch/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/discord/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/eight-million/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/eleventy-font-awesome/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/eleventy-one-point-oh/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/eleventy-v1-beta/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/eleventy-v3-1/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/eleventy-v3/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/espbn/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/five-million/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/four-million/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/github-issues/`: No rel=canonical link, and the site links to URLs with query strings
- `/blog/james-williamson/`: No rel=canonical link, and the site links to URLs with query strings
- and 124 more (run with --full)

### `meta.description.duplicate` (medium, 7, 7 pages)

**Fix:** Write a description specific to this page's content.

**Verify:** Re-crawl: no other indexable page carries the same description

- `/authors/madrilene/`: Meta description is shared by 3 indexable pages
- `/docs/i18n/`: Meta description is shared by 2 indexable pages
- `/docs/local-installation/`: Meta description is shared by 2 indexable pages
- `/docs/plugins/i18n/`: Meta description is shared by 2 indexable pages
- `/docs/supporters/`: Meta description is shared by 2 indexable pages
- `/mascot/`: Meta description is shared by 3 indexable pages
- `/super-professional-business-network/`: Meta description is shared by 3 indexable pages

### `http.mixed-host` (medium, 2, 2 pages)

**Fix:** Rewrite internal links to use https://www.11ty.dev (or root-relative paths) so every link resolves without a redirect.

**Verify:** Re-crawl: all internal links on the page share the site's scheme and host

- `/blog/eleventy-one-point-oh/`: Internal links use a different host or scheme from https://www.11ty.dev, e.g. https://11ty.dev/docs/community/
- `/firehose/`: Internal links use a different host or scheme from https://www.11ty.dev, e.g. https://11ty.dev/youtube

### `links.redirected-internal` (low, 3, 3 pages)

**Fix:** Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.

**Verify:** Re-crawl: internal links on the page resolve with no redirect

By target (3 distinct URLs explain 3 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `https://11ty.dev/docs/community/` | 301 | redirect | `/docs/community/` | 1 |
| `/docs/plugins/official/` | 301 | redirect | `/docs/plugins/` | 1 |
| `/docs/memoize` | 301 | redirect | `/docs/filters/` | 1 |

- `/blog/eleventy-one-point-oh/`: 1 internal link go through a redirect, e.g. https://11ty.dev/docs/community/ -> https://www.11ty.dev/docs/community/
- `/docs/create-plugin/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/plugins/official/ -> https://www.11ty.dev/docs/plugins/
- `/docs/filters/slugify/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/memoize -> https://www.11ty.dev/docs/filters/

### `html.lang-missing` (low, 2, 2 pages)

**Fix:** Add lang to the <html> element, e.g. <html lang="en-GB">.

**Verify:** Re-crawl: <html lang> present

- `/imports/facepile.html`: <html> has no lang attribute
- `/imports/logo-cloud.html`: <html> has no lang attribute

### `http.origin-redirect` (low, 1, 1 page)

**Fix:** Redirect http://11ty.dev/ straight to https://www.11ty.dev/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://11ty.dev/`: http://11ty.dev/ takes 2 hops to reach https://www.11ty.dev/

### `title.missing` (high, 2, 2 pages)

**Fix:** Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1.

**Verify:** Re-crawl: <title> present, 10 to 70 characters, unique across indexable pages

- `/imports/facepile.html`: No <title> element in server HTML
- `/imports/logo-cloud.html`: No <title> element in server HTML

### `h1.missing` (medium, 3, 3 pages)

**Fix:** Add one <h1> that states the page topic. Usually the visible page heading should become the h1.

**Verify:** Re-crawl: exactly one <h1>

- `/docs/local-installation/`: No <h1> in server HTML
- `/imports/facepile.html`: No <h1> in server HTML
- `/imports/logo-cloud.html`: No <h1> in server HTML

### `html.viewport-missing` (medium, 2, 2 pages)

**Fix:** Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>.

**Verify:** Re-crawl: viewport meta present

- `/imports/facepile.html`: No viewport meta tag, page will fail mobile-friendly checks
- `/imports/logo-cloud.html`: No viewport meta tag, page will fail mobile-friendly checks

### `meta.description.missing` (medium, 2, 2 pages)

**Fix:** Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords.

**Verify:** Re-crawl: meta description present, 50 to 160 characters, unique across indexable pages

- `/imports/facepile.html`: No meta description
- `/imports/logo-cloud.html`: No meta description

### `schema.page-missing` (low, 148, site-wide (148 of 149 pages))

**Fix:** Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner.

**Verify:** Re-crawl: the page has at least one JSON-LD block

- `/authors/madrilene/`: Indexable page has no structured data at all
- `/blog/`: Indexable page has no structured data at all
- `/blog/11ties/`: Indexable page has no structured data at all
- `/blog/11ty-conf-final-week/`: Indexable page has no structured data at all
- `/blog/awesome-possum/`: Indexable page has no structured data at all
- `/blog/bbv8/`: Indexable page has no structured data at all
- `/blog/build-awesome-pro/`: Indexable page has no structured data at all
- `/blog/build-awesome/`: Indexable page has no structured data at all
- `/blog/cloudcannon/`: Indexable page has no structured data at all
- `/blog/community-survey-results/`: Indexable page has no structured data at all
- `/blog/conference/`: Indexable page has no structured data at all
- `/blog/dependency-watch/`: Indexable page has no structured data at all
- `/blog/discord/`: Indexable page has no structured data at all
- `/blog/eight-million/`: Indexable page has no structured data at all
- `/blog/eleventy-font-awesome/`: Indexable page has no structured data at all
- `/blog/eleventy-one-point-oh/`: Indexable page has no structured data at all
- `/blog/eleventy-v1-beta/`: Indexable page has no structured data at all
- `/blog/eleventy-v3-1/`: Indexable page has no structured data at all
- `/blog/eleventy-v3/`: Indexable page has no structured data at all
- `/blog/espbn/`: Indexable page has no structured data at all
- `/blog/five-million/`: Indexable page has no structured data at all
- `/blog/four-million/`: Indexable page has no structured data at all
- `/blog/github-issues/`: Indexable page has no structured data at all
- `/blog/james-williamson/`: Indexable page has no structured data at all
- `/blog/jamstack-survey-2021/`: Indexable page has no structured data at all
- and 123 more (run with --full)

### `ai.content-unstructured` (low, 4, 4 pages)

**Fix:** Break the page into sections with h2 or h3 headings that name the question each section answers, and open each section with a one or two sentence direct answer before the detail. Do not change the meaning of the copy.

**Verify:** Re-crawl: at least two h2 or h3 headings on the page

- `/docs/projects/`: 729 words under 1 subheading (h2 or h3): answer engines quote self-contained sections, and a wall of text has none to lift
- `/docs/samples/`: 2439 words under 1 subheading (h2 or h3): answer engines quote self-contained sections, and a wall of text has none to lift
- `/docs/supporters/`: 894 words under 0 subheadings (h2 or h3): answer engines quote self-contained sections, and a wall of text has none to lift
- `/docs/testimonials/`: 962 words under 1 subheading (h2 or h3): answer engines quote self-contained sections, and a wall of text has none to lift

### `og.missing` (low, 2, 2 pages)

**Fix:** Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL).

**Verify:** Re-crawl: og:title, og:description and og:image all present

- `/imports/facepile.html`: Missing og:title, og:description, og:image
- `/imports/logo-cloud.html`: Missing og:title, og:description, og:image

### `ai.llms-txt-missing` (low, 1, 1 page)

**Fix:** Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.

**Verify:** Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page

- `/llms.txt`: No /llms.txt (404)

### `schema.home-missing-org` (low, 1, 1 page)

**Fix:** Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.

**Verify:** Re-crawl: home page JSON-LD includes Organization or WebSite

- `/`: Home page has no Organization or WebSite structured data

### `meta.description.length` (low, 116, 116 pages)

**Fix:** Expand to 120 to 155 characters with a concrete benefit.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/`: Meta description is 43 characters
- `/authors/madrilene/`: Meta description is 19 characters
- `/blog/`: Meta description is 15 characters
- `/blog/11ty-conf-final-week/`: Meta description is 40 characters
- `/blog/build-awesome/`: Meta description is 40 characters
- `/blog/cloudcannon/`: Meta description is 36 characters
- `/blog/conference/`: Meta description is 44 characters
- `/blog/discord/`: Meta description is 35 characters
- `/blog/eight-million/`: Meta description is 39 characters
- `/blog/eleventy-font-awesome/`: Meta description is 39 characters
- `/blog/eleventy-one-point-oh/`: Meta description is 47 characters
- `/blog/eleventy-v3/`: Meta description is 44 characters
- `/blog/five-million/`: Meta description is 38 characters
- `/blog/four-million/`: Meta description is 38 characters
- `/blog/jamstack-survey-2021/`: Meta description is 49 characters
- `/blog/jamstack-survey-2022/`: Meta description is 49 characters
- `/blog/mascot-david/`: Meta description is 49 characters
- `/blog/product-hunt/`: Meta description is 39 characters
- `/blog/register-for-11ty-conf/`: Meta description is 48 characters
- `/blog/review-2024/`: Meta description is 35 characters
- `/blog/six-million/`: Meta description is 37 characters
- `/blog/stability/`: Meta description is 36 characters
- `/blog/sustainability-fundraising/`: Meta description is 47 characters
- `/blog/three-million/`: Meta description is 39 characters
- `/blog/youtube-channel/`: Meta description is 39 characters
- and 91 more (run with --full)

### `title.length` (low, 5, 5 pages)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/blog/bbv8/`: Title is 86 characters: "The `v8` release of Eleventy’s Base Blog starter project using Eleventy 2.0 — Eleventy"
- `/blog/build-awesome-pro/`: Title is 74 characters: "Back Build Awesome Pro and make it easier to build for the web! — Eleventy"
- `/blog/eleventy-v3-1/`: Title is 73 characters: "Eleventy v3.1.0 is now available — 11% faster and 22% smaller! — Eleventy"
- `/docs/quicktips/create-multiple-computed-data-elements/`: Title is 91 characters: "Quick Tip: Transform Global Data using an `eleventyComputed.js` Global Data File — Eleventy"
- `/docs/quicktips/eliminate-js/`: Title is 76 characters: "Quick Tip: Fetch GitHub Stargazers Count (and More) at Build Time — Eleventy"

### `sitemap.no-lastmod` (low, 1, 1 page)

**Fix:** Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it.

**Verify:** Re-crawl: sitemap entries carry <lastmod>

- `/sitemap.xml`: Sitemap lists 229 URLs with no <lastmod> on any of them
