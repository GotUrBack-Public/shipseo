# Your SEO to-do list for smith-plumbing.example

We could not tell which website builder your site uses, so the steps are general. If you use one, run again with --platform wix, squarespace, wordpress, shopify, webflow or godaddy.

11 things to fix, most important first. Tick them off as you go, then check the site again to confirm each one.

## You can do this yourself

### [ ] Some pages do not load

**Important** (stops indexing). Pages that return an error lose their place in Google, and visitors hit a dead end.

1. Open each address listed below.
2. If the page should exist, republish or restore it.
3. If it is gone for good, redirect the old address to the closest page and remove links to it.

Where: https://smith-plumbing.example/old-prices/

Help: https://www.google.com/search?q=301%20redirect

### [ ] Your site links to pages that do not exist

**Important** (stops indexing). Broken links frustrate visitors and waste Google's visits.

1. Open each page listed, find the link and change it to the right page, or remove it.
2. If many pages link to the same missing address, redirect that address to the right page instead.

Where: https://smith-plumbing.example/about/

Help: https://www.google.com/search?q=edit%20link

### [ ] Pages are hidden from Google but listed in your sitemap

**Fix now** (mixed signals). You are telling Google two opposite things, so it trusts your sitemap less.

1. For each page listed: if it should be found in Google, switch off the hide-from-search setting. If it should stay hidden, it should not be in the sitemap (most builders remove it once it is hidden).

Where: https://smith-plumbing.example/services/

Help: https://www.google.com/search?q=hide%20page%20from%20search%20engines

### [ ] Pages have no description for Google

**Worth fixing** (how you show up). The description is the grey text under your link in Google; a good one gets more clicks.

1. For each page listed, write one or two sentences (about 120 to 155 characters) that say what the page offers and why someone should click.

Where: https://smith-plumbing.example/contact/

Help: https://www.google.com/search?q=SEO%20description

### [ ] Your home page does not tell Google who you are

**Nice to have** (how you show up). Business details (name, logo, contact) help Google and AI assistants show the right information about you.

1. Fill in your business name, logo, address, phone and social profiles in your platform or SEO plugin's business settings.

Where: https://smith-plumbing.example/

Help: https://www.google.com/search?q=business%20information%20structured%20data

## Ask your web designer or developer

### [ ] Your site gives Google mixed messages about hiding pages

**Important** (stops indexing). One setting says show this page in Google and another says hide it. Google always obeys the hide, so the page stays out of search. Rules written in robots.txt as Noindex are ignored completely. Affects 2 pages.

1. Decide whether each page listed should be found in Google.
2. Make every setting say the same thing: the page's own search setting, any SEO plugin or app setting, and any header your host adds.
3. If robots.txt has Noindex lines, remove them and use the page's own hide-from-search setting instead.

Where: https://smith-plumbing.example/robots.txt, https://smith-plumbing.example/services/

Help: https://www.google.com/search?q=hide%20page%20from%20search%20engines

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of smith-plumbing.example (ShipSEO) found a problem I cannot fix from my editor: your site gives Google mixed messages about hiding pages.

What it found: robots.txt has 1 Noindex line (Noindex: /quote/). Google has ignored these since September 2019, so those pages can still be indexed
Affected: 2 pages, including:
- https://smith-plumbing.example/robots.txt
- https://smith-plumbing.example/services/
Suggested fix: Move each Noindex rule to a robots meta tag or an X-Robots-Tag header on the pages themselves, then delete the Noindex lines from robots.txt.
Check id: robots.noindex-conflict

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

### [ ] The dates in your sitemap are in the wrong format

**Nice to have** (mixed signals). Search engines ignore a change date they cannot read, so this signal is lost.

1. Dates must look like 2026-12-20, or 2026-12-20T09:30:00+00:00 with a time zone.
2. If a plugin or platform makes the sitemap, update it or report it to them.

Where: https://smith-plumbing.example/sitemap.xml

Help: https://www.google.com/search?q=sitemap%20lastmod%20format

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of smith-plumbing.example (ShipSEO) found a problem I cannot fix from my editor: the dates in your sitemap are in the wrong format.

What it found: Every <lastmod> values are not in W3C Datetime format, e.g. "2026-12-01T09:00:00". Search engines ignore a lastmod they cannot read.
Affected: https://smith-plumbing.example/sitemap.xml
Suggested fix: Write <lastmod> as a date (2026-12-20) or a full date and time with a time zone (2026-12-20T09:30:00+00:00 or 2026-12-20T09:30:00Z). A time with no time zone, or a space instead of the T, is not valid.
Check id: sitemap.lastmod-format

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

### [ ] Some pages have no extra details for search engines

**Nice to have** (how you show up). Structured details tell search engines and AI assistants what a page is (a product, a service, an article); pages without them are understood less well. Affects 2 pages.

1. Ask your web designer to add structured details to the page templates listed, starting with the pages that sell or explain what you do.

Where: https://smith-plumbing.example/about/, https://smith-plumbing.example/contact/

Help: https://www.google.com/search?q=structured%20data

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of smith-plumbing.example (ShipSEO) found a problem I cannot fix from my editor: some pages have no extra details for search engines.

What it found: Indexable page has no structured data at all
Affected: 2 pages, including:
- https://smith-plumbing.example/about/
- https://smith-plumbing.example/contact/
Suggested fix: Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner.
Check id: schema.page-missing

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

### [ ] No llms.txt file (optional)

**Nice to have** (how you show up). llms.txt is a new, optional summary of your site for AI assistants. Nice to have, not required.

1. If your platform lets you add a file at /llms.txt, add a short summary of your business and links to your key pages. If it does not, skip this one.

Where: https://smith-plumbing.example/llms.txt

Help: https://www.google.com/search?q=llms.txt

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of smith-plumbing.example (ShipSEO) found a problem I cannot fix from my editor: no llms.txt file (optional).

What it found: No /llms.txt (404)
Affected: https://smith-plumbing.example/llms.txt
Suggested fix: Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.
Check id: ai.llms-txt-missing

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

### [ ] gsc.low-ctr

**Nice to have** (how you show up). 

1. Rewrite the title and meta description to answer the query people see it for. Check the page's top queries in Search Console first; a rich result or AI Overview above it can also explain low CTR.

Where: https://smith-plumbing.example/

Help: https://www.google.com/search?q=gsc.low-ctr

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of smith-plumbing.example (ShipSEO) found a problem I cannot fix from my editor: gsc.low-ctr.

What it found: 4.2% click-through at average position 3.2 from 9800 impressions; a plain result there usually gets about 10% (rough benchmark). Title: "Smith Plumbing: family plumbers in Leeds since 1998"
Affected: https://smith-plumbing.example/
Suggested fix: Rewrite the title and meta description to answer the query people see it for. Check the page's top queries in Search Console first; a rich result or AI Overview above it can also explain low CTR.
Check id: gsc.low-ctr

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

### [ ] Images make the page jump while it loads

**Nice to have** (housekeeping). Images without a set size push the text around as they load, which Google measures and counts against you.

1. Ask whoever built the site to add width and height to images, or set the image area's size in the theme.

Where: https://smith-plumbing.example/

Help: https://www.google.com/search?q=image%20layout%20shift

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of smith-plumbing.example (ShipSEO) found a problem I cannot fix from my editor: images make the page jump while it loads.

What it found: 1 of 1 images have no width and height, e.g. /van.jpg
Affected: https://smith-plumbing.example/
Suggested fix: Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS).
Check id: images.dimensions-missing

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

---

Made with ShipSEO 1.1.0, free and open source: https://nate-dawg-519.github.io/shipseo/
