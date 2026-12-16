# Hacker News

## Title

Show HN: ShipSEO – an SEO crawler that opens a pull request instead of a report

(80 characters is the limit. Alternatives if that one feels flat: "Show HN: I crawled 20 famous sites with my SEO tool. Five have no canonicals" is 76 and will do better on the front page but reads as a stunt; your call.)

## URL

https://github.com/nate-dawg-519/shipseo

## First comment (post it yourself, immediately)

I run a 600-page news site from a Raspberry Pi. Every SEO tool I tried gave me a PDF and I never did anything with it, because the work is not finding the missing tag, it is finding which template emits it, changing it, deploying and checking it actually went away. So I built the tool that does that second half.

ShipSEO is a Node crawler (no Python, no headless browser, one dependency) plus a set of skills for Claude Code, Cursor and Codex. The agent crawls your live site, finds the file behind each finding, fixes it, rebuilds, re-crawls the local build with the same URLs, and opens one PR whose body is the before/after diff. If a finding does not go away in the re-crawl, it is dropped from the PR. If something new appears, the PR does not open.

Three things I think are worth your time:

1. Every one of the 50 checks ships with a fixture that makes it fire and one that keeps it silent, and the finding format, check ids and CLI are frozen by a contract test. I wanted something you could build on without it moving.

2. I ran it against 20 sites you know (nextjs.org, svelte.dev, tailwindcss.com, docs.github.com, stripe.com, gov.uk, MDN, Shopify, Squarespace, Webflow and so on), 150 pages each. Five of them have no rel=canonical on any page. Three have no sitemap. docs.github.com lists eight hreflang alternates on every English page and never the page itself. Nobody blocks AI crawlers. Full table and method here: https://github.com/nate-dawg-519/shipseo/blob/main/docs/proof/20-sites.md

3. A report about other people's sites proves the crawler, not the fix loop, so I ran the loop on one of them. 11ty.dev still had no canonical on any page when I re-crawled it on 11 December. The fix is one line in their base layout, using the productionUrl filter they already use for og:url. Rebuilt locally, every URL re-crawled: 239 of 243 pages fixed, and the built output differs only by the new tag. The four left are HTML fragments their sitemap lists as pages, which I mentioned in the PR rather than touched. PR: https://github.com/11ty/docs/pull/2424

The first pass of that run also found four bugs in my crawler (it called Svelte's Discord redirect a broken link, it mangled URLs containing the word "key", it rejected zh-Hans as an hreflang code, and it declared 104 Webflow pages dead because they send 17 KB of headers and Node's fetch stops at 16). They are listed in the same doc. Running against sites you did not build is how you learn what you assumed.

Privacy: it only contacts the site you point it at. There is a host allowlist in front of every request, the report lists every host it talked to, no telemetry, no account. Optional "deep" providers (PageSpeed, DataForSEO, haimaker) use your own keys and run under a per-run budget. One of those has a referral link in the connect screen, marked as such, next to the plain link.

If you only want to see what it finds on your own site, there is a free paste-a-URL checker (100 pages, no account, nothing installed): https://nate-dawg-519.github.io/shipseo/check/

Apache 2.0. Happy to answer anything.

## If it gets traction

Reply to the first three substantive comments within the hour; after that HN is mostly self-sustaining. Do not argue with "Screaming Frog does this"; agree, and say which half it does not do. If someone from one of the 20 sites turns up, offer to open the PR for them. That is the best possible outcome of the thread.
