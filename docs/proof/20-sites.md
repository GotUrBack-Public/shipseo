# 20 well-known sites, 3,000 pages, one crawler

Run on 28 October 2026 with ShipSEO 0.3.0, from one machine, 150 pages per site, four sites at a time. Every run exited 0. Nothing here was edited by hand; the three full reports in [`20-sites/`](20-sites/) are exactly what the tool wrote.

This is a stress test of the crawler, not an audit of anyone's SEO. 150 pages is a sample: for gov.uk that is 150 of 476,974 sitemap URLs. Counts are per page, so "149 pages without a canonical" is one template, which is how the report presents it.

## Totals

- 3,000 pages fetched, 17,983 internal link targets status-checked
- 7,612 findings, which the reports collapse to between 8 and 20 distinct causes per site (mean 14)
- 0 crashes, 0 hung workers, 0 off-site requests, apart from one sitemap served from a CDN (webflow.com; the host is listed in that report under "Hosts contacted")

## Per site

| Site | Built with | Findings | Critical | High | Safe to fix today | Loudest two |
|---|---|---|---|---|---|---|
| squarespace.com | Squarespace | 838 | 2 | 1 | 683 | images without alt, images without dimensions |
| webflow.com | Webflow | 793 | 8 | 148 | 619 | links through redirects, one dead footer link |
| svelte.dev | SvelteKit | 604 | 0 | 3 | 451 | no canonicals, links through redirects |
| docs.github.com | Next.js | 543 | 0 | 1 | 503 | no canonicals, hreflang without self-reference |
| stripe.com | custom | 513 | 2 | 0 | 279 | links through redirects, two h1s |
| ghost.org | Ghost | 491 | 1 | 6 | 387 | links through redirects, images without dimensions |
| gohugo.io | Hugo | 453 | 0 | 0 | 312 | no canonicals, images without dimensions |
| nhs.uk | custom | 447 | 3 | 10 | 316 | links through redirects, no Open Graph |
| developer.mozilla.org | custom | 390 | 2 | 2 | 298 | links through redirects, no Open Graph |
| tailwindcss.com | Next.js | 373 | 0 | 1 | 352 | no canonicals, links through redirects |
| shopify.com | Shopify | 336 | 8 | 3 | 181 | images without dimensions, long titles |
| docusaurus.io | Docusaurus | 316 | 0 | 105 | 38 | duplicate descriptions, duplicate titles |
| gov.uk | custom | 310 | 32 | 0 | 153 | long titles, images without dimensions |
| 11ty.dev | Eleventy | 305 | 0 | 11 | 169 | no canonicals, description length |
| jekyllrb.com | Jekyll | 231 | 0 | 13 | 5 | description length, multiple h1s |
| nextjs.org | Next.js | 204 | 0 | 23 | 71 | description length, title length |
| astro.build | Astro | 199 | 0 | 66 | 44 | duplicate descriptions, duplicate titles |
| developers.cloudflare.com | Astro | 101 | 0 | 2 | 32 | description length, thin server HTML |
| vitepress.dev | VitePress | 83 | 0 | 13 | 10 | description length, thin server HTML |
| wordpress.org | WordPress | 82 | 0 | 0 | 29 | description length, no Open Graph |

"Safe to fix today" is the count of findings whose fix adds something missing or repoints something broken, which the Fix mode applies without asking. The rest change an existing value and are listed under "Needs a decision".

## What stood out

Each of these was checked by hand against the live site after the crawl.

**Five sites have no `rel="canonical"` on almost any page**: gohugo.io (150 of 150), tailwindcss.com (149), 11ty.dev (149), docs.github.com (149), svelte.dev (145). All five are template-level: one line in one layout file. Five more have it missing on a handful of pages.

**Three sites have no XML sitemap at all**: svelte.dev, tailwindcss.com and docs.github.com return 404 for `/sitemap.xml` and `/sitemap_index.xml`, and their robots.txt has no `Sitemap:` line.

**docs.github.com lists eight hreflang alternates on every English page and never the page itself.** `/en/get-started` points at es, ja, pt, zh-Hans, ru, fr, ko and de, with no `en` entry. Google documents that a set without a self-reference may be ignored.

**One dead link in a site-wide element shows up on every page.** webflow.com links to `/customers/hunt-gather` (404) from 144 of 150 pages. squarespace.com links to `/preise`, the German pricing URL, from the footer of all 150 English pages; it redirects to `/pricing`. developer.mozilla.org's logo links to `/`, which redirects to `/en-US/`, on 149 pages. tailwindcss.com's nav links to `/docs`, which redirects to `/docs/installation/using-vite`, on 148 pages. None of these is serious on its own; all of them are one edit.

**gov.uk's sitemap lists pages marked `noindex, nofollow`.** 31 of the 150 sampled URLs were employment tribunal decisions carrying a noindex robots meta tag while listed in the sitemap. The noindex is almost certainly intended, since tribunal decisions name individuals and are kept out of search results on purpose. So the sitemap is the bug: it should leave those pages out. (Corrected 20 December 2026 after feedback; the first version said only that the two disagreed.)

**Nobody blocks AI crawlers.** 0 of 20 disallow GPTBot, ClaudeBot or PerplexityBot in robots.txt, and 0 of 20 serve those user agents a different home page from a browser. 10 of 20 publish an `llms.txt`.

**Images without `width` and `height` are everywhere**: 18 of 20 sites, 1,034 pages. It is the most common cause of layout shift and the fix is mechanical.

**Astro's social redirect pages have no `<title>`**: `/on/bluesky/`, `/on/linkedin/`, `/on/reddit/`, `/on/youtube/`. Four pages, one template.

## What the crawler got wrong first

The first pass over these sites, earlier the same night, found four bugs in ShipSEO. All four are fixed and tested in 0.3.0, and the numbers above are from the second pass.

1. Links that redirect off-site (`svelte.dev/chat` to Discord, `/auth/login` to GitHub, a Stripe PDF on a CDN) were reported as broken. The host allowlist refused the hop and the refusal was recorded as "no response". They are now reported as the redirect they are, and the other host is still never contacted.
2. The credential scrubber rewrote URL slugs containing "key" or "token" (`keegan-michael-key-…`, `adobe-fonts-api-token`) and, in one case, ate the comma after a JSON value, which left webflow.com's `before.json` unparseable.
3. `zh-Hans`, `zh-Hant-TW`, `sr-Latn-RS` and `lo-LA` were flagged as invalid hreflang codes. Script subtags are valid, and LA is Laos. docs.github.com, shopify.com and wordpress.org were wrongly flagged.
4. webflow.com sends 17.7 KB of response headers. Node's `fetch` gives up at 16 KB, so 104 pages read as dead. The crawler now falls back to a plain HTTP request with a larger cap for that URL.

Running a crawler against sites you did not build is how you find out what it assumes. This file exists so you can see what it assumed.

## Reproduce

```bash
for s in nextjs.org astro.build svelte.dev gohugo.io jekyllrb.com www.11ty.dev docusaurus.io vitepress.dev \
         wordpress.org ghost.org www.shopify.com www.squarespace.com webflow.com www.gov.uk www.nhs.uk \
         developer.mozilla.org stripe.com docs.github.com tailwindcss.com developers.cloudflare.com; do
  npx shipseo check "https://$s" --max 150 --quiet --no-deep --out "stress/$s"
done
```

Numbers will drift as the sites change. That is rather the point.
