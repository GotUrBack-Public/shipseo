# Your SEO to-do list for blinkedpuzzles.com

We could not tell which website builder your site uses, so the steps are general. If you use one, run again with --platform wix, squarespace, wordpress, shopify, webflow or godaddy.

5 things to fix, most important first. Tick them off as you go, then check the site again to confirm each one.

## You can do this yourself

### [ ] Some descriptions are too long or too short

**Nice to have** (housekeeping). Google cuts long ones off mid-sentence and often ignores very short ones.

1. Rewrite each description listed to about 120 to 155 characters.

Where: https://blinkedpuzzles.com/brain/

Help: https://www.google.com/search?q=SEO%20description

### [ ] Some titles are too long or too short

**Nice to have** (housekeeping). Google cuts off long titles after about 60 characters and rewrites very short ones.

1. Rewrite each title listed to about 50 to 60 characters, with the most important words first.

Where: https://blinkedpuzzles.com/daily/2026-12-12/

Help: https://www.google.com/search?q=SEO%20title

## Ask your web designer or developer

### [ ] Pages show almost nothing until scripts run

**Nice to have** (stops indexing). AI crawlers and some search engines read the page before scripts run, so they see an empty page. Affects 19 pages.

1. Ask whoever built the site to render the main text on the server (server-side rendering or a static build).

Where: https://blinkedpuzzles.com/arcade/, https://blinkedpuzzles.com/daily/2026-12-02/, https://blinkedpuzzles.com/daily/2026-12-03/, https://blinkedpuzzles.com/daily/2026-12-04/, https://blinkedpuzzles.com/daily/2026-12-05/, https://blinkedpuzzles.com/daily/2026-12-06/, https://blinkedpuzzles.com/daily/2026-12-07/, https://blinkedpuzzles.com/daily/2026-12-08/, https://blinkedpuzzles.com/daily/2026-12-09/, https://blinkedpuzzles.com/daily/2026-12-10/ and 9 more

Help: https://www.google.com/search?q=server%20side%20rendering%20SEO

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of blinkedpuzzles.com (ShipSEO) found a problem I cannot fix from my editor: pages show almost nothing until scripts run.

What it found: Only 63 words of text in server HTML
Affected: 19 pages, including:
- https://blinkedpuzzles.com/arcade/
- https://blinkedpuzzles.com/daily/2026-12-02/
- https://blinkedpuzzles.com/daily/2026-12-03/
- https://blinkedpuzzles.com/daily/2026-12-04/
- https://blinkedpuzzles.com/daily/2026-12-05/
Suggested fix: Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex.
Check id: html.thin-server-html

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

### [ ] Your site address does not settle on one version

**Nice to have** (mixed signals). Visitors and Google can land on http, https, www and non-www copies; each extra hop wastes time and splits trust between copies.

1. Decide on one address (for example https://www.yoursite.com).
2. Make every other version (http, with or without www) go straight to it in one step.

Where: http://www.blinkedpuzzles.com/

Help: https://www.google.com/search?q=primary%20domain%20redirect%20https

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of blinkedpuzzles.com (ShipSEO) found a problem I cannot fix from my editor: your site address does not settle on one version.

What it found: http://www.blinkedpuzzles.com/ takes 2 hops to reach https://blinkedpuzzles.com/
Affected: http://www.blinkedpuzzles.com/
Suggested fix: Redirect http://www.blinkedpuzzles.com/ straight to https://blinkedpuzzles.com/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.
Check id: http.origin-redirect

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

### [ ] Some pages have no extra details for search engines

**Nice to have** (how you show up). Structured details tell search engines and AI assistants what a page is (a product, a service, an article); pages without them are understood less well. Affects 123 pages.

1. Ask your web designer to add structured details to the page templates listed, starting with the pages that sell or explain what you do.

Where: https://blinkedpuzzles.com/arcade/, https://blinkedpuzzles.com/brain/, https://blinkedpuzzles.com/contact/, https://blinkedpuzzles.com/daily/, https://blinkedpuzzles.com/daily/2026-12-02/, https://blinkedpuzzles.com/daily/2026-12-03/, https://blinkedpuzzles.com/daily/2026-12-04/, https://blinkedpuzzles.com/daily/2026-12-05/, https://blinkedpuzzles.com/daily/2026-12-06/, https://blinkedpuzzles.com/daily/2026-12-07/ and 113 more

Help: https://www.google.com/search?q=structured%20data

<details><summary>Message to copy and send</summary>

```text
Hello,

A free SEO check of blinkedpuzzles.com (ShipSEO) found a problem I cannot fix from my editor: some pages have no extra details for search engines.

What it found: Indexable page has no structured data at all
Affected: 123 pages, including:
- https://blinkedpuzzles.com/arcade/
- https://blinkedpuzzles.com/brain/
- https://blinkedpuzzles.com/contact/
- https://blinkedpuzzles.com/daily/
- https://blinkedpuzzles.com/daily/2026-12-02/
Suggested fix: Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner.
Check id: schema.page-missing

Could you take a look, or tell me if there is a setting I can change myself?

Thank you
```

</details>

---

Made with ShipSEO 1.1.0, free and open source: https://nate-dawg-519.github.io/shipseo/
