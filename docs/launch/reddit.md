# Reddit

Post to r/TechSEO first (smallest, most technical, least likely to remove it), r/webdev the next day, r/SEO the day after. Flair as "Tool" or "Open source" where offered. Reddit punishes identical cross-posts on the same day and rewards replying to every comment in the first two hours.

## Title

I crawled 20 well-known sites with an open-source SEO tool I built. Five have no canonicals, three have no sitemap, and my crawler had four bugs of its own.

## Body

Background: I run a 600-page news site and got tired of SEO audits that end in a PDF. The hard part was never the audit. It was working out which template sets the broken thing, changing it, deploying, and checking it worked. So I built a tool that does that part: it crawls the live site, fixes the source in your repo, rebuilds, re-crawls the local build, and opens one pull request with the before/after as the description. Report-only mode exists if you just want the findings.

**Who it is for.** Two ways in. If you edit your site in Wix, Squarespace, WordPress or Shopify, use the web checker (https://nate-dawg-519.github.io/shipseo/check/): paste your address and get a plain-English to-do list with steps for your builder, plus a ready-to-send message for anything only your platform or web designer can change. If your site is code in a Git repo, `/shipseo` in Claude Code, Cursor or Codex makes the fixes and opens one verified pull request.

It is called ShipSEO, it is Apache 2.0, it is Node only (no Python, no headless browser), and the free checks never need an API key. Repo: https://github.com/nate-dawg-519/shipseo

I pointed it at 20 sites people here will recognise, 150 pages each, to see what breaks. Here is what came back. Everything below was checked by hand against the live site afterwards, and the full table is in the repo.

**No `rel="canonical"` on almost any page:** gohugo.io, tailwindcss.com, 11ty.dev, docs.github.com, svelte.dev. All five are one line in one layout file. To prove that rather than claim it, I ran the full loop on 11ty.dev (re-crawled 11 December, 243 of 243 pages without one): one line in `base.njk` using the site's own `productionUrl` filter, local build re-crawled, 239 of 243 fixed and nothing else in the output changed. The PR is open here: https://github.com/11ty/docs/pull/2424

**No XML sitemap at all:** svelte.dev, tailwindcss.com, docs.github.com. 404 on both standard paths and no `Sitemap:` line in robots.txt.

**docs.github.com** lists eight hreflang alternates on every English page (es, ja, pt, zh-Hans, ru, fr, ko, de) and never includes `en` itself. Google's docs say a set without a self-reference may be ignored.

**One dead link in a site-wide element, on every page:** webflow.com links to `/customers/hunt-gather` (404) from 144 of 150 pages. squarespace.com's English footer links to `/preise` (the German pricing URL) on all 150 pages; it redirects to `/pricing`. MDN's logo goes to `/`, which redirects to `/en-US/`, on 149 pages. None of these matters much on its own. All of them are one edit, and all of them get counted 150 times by a tool that reports per page, which is why mine groups by cause.

**gov.uk's sitemap lists pages marked noindex,nofollow.** 31 of the 150 sampled URLs (employment tribunal decisions). The noindex is almost certainly deliberate, so the sitemap is the bug: it should leave them out.

**Nobody blocks AI crawlers.** 0 of 20 disallow GPTBot, ClaudeBot or PerplexityBot, and 0 of 20 serve those user agents a different home page. 10 of 20 have an llms.txt.

**Images without width and height:** 18 of 20 sites, 1,034 of 3,000 pages. Still the most common cause of layout shift.

**What my crawler got wrong first.** The first pass found four bugs in the tool, which is the real reason to do this:

1. Links that redirect off-site (svelte.dev/chat to Discord, /auth/login to GitHub) were reported as broken, because the host allowlist refused the hop and the refusal was recorded as "no response".
2. The credential scrubber (it strips anything that looks like an API key from reports) rewrote URL slugs containing "key" or "token" and, once, ate the comma after a JSON value.
3. It rejected `zh-Hans`, `zh-Hant-TW` and `sr-Latn-RS` as invalid hreflang codes. Script subtags are valid. It also thought LA was a made-up region; LA is Laos.
4. webflow.com sends 17.7 KB of response headers. Node's fetch stops at 16 KB, so 104 pages looked dead.

All four are fixed with tests in the version that is published; the numbers above are from the second pass.

**What it is not.** It does technical SEO and AI crawler access: titles, descriptions, canonicals, robots, sitemaps, redirects, links, structured data, Open Graph, hreflang, image attributes, llms.txt. No keyword research, no backlinks, no content scoring. If you want Core Web Vitals, rankings or whether ChatGPT cites you, there is an optional mode that uses your own PageSpeed, DataForSEO or haimaker keys under a budget you set, and I will be upfront that one of those links is a referral link, marked as such, next to the plain one.

**Privacy**, since someone will ask: it only ever contacts the site you point it at. There is an allowlist in front of every request, the report lists every host contacted, no telemetry, no account.

**Try it without installing anything:** paste a URL into https://nate-dawg-519.github.io/shipseo/check/ (up to 100 pages, free, no account). The full fix loop needs the CLI and your coding agent.

If you run one of the sites above and want the PR rather than the write-up, say so and I will open it.

## Comments to expect

- "Canonicals on a site with no duplicates are pointless." Fair in theory. In practice every one of those sites is reachable with tracking parameters, and three of the five also have no sitemap, so Google is picking the canonical itself with no hint. Still, the tool marks it medium, not high.
- "150 pages isn't the site." Correct, and the write-up says so. It is a stress test of the crawler with interesting side effects.
- "Did you tell them?" Not yet. Offering the PR in public is the telling. (If you would rather email a few first, do it the day before.)
