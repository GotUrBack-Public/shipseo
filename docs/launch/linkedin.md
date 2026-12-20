# LinkedIn

Plain text, no hashtags in the body (three at the end if you must), one link in the first comment rather than the post. Line breaks every one or two sentences; LinkedIn truncates after three lines, so the first three have to earn the click on "see more".

## Post

I pointed my SEO tool at twenty websites you know. Five of them have no canonical tag on any page. Three have no sitemap. GitHub's docs list eight languages on every page and forget the one you are reading.

None of those sites is badly run. Stripe, GOV.UK, the NHS, Shopify, MDN, Tailwind, Svelte. Some of the best engineering teams on the web. That is rather the point.

I built ShipSEO because I run a 600-page news site on a Raspberry Pi and I had a folder of SEO audits I never acted on. The audit was never the hard part. The hard part is finding which template emits the broken tag, changing it, deploying, and checking it actually went away. So the tool does that half: it crawls the live site, fixes the source in the repo, rebuilds, re-crawls, and opens one pull request with the before and after as the description. No PR until the re-crawl shows the problem gone.

**Who it is for.** Two ways in. If you edit your site in Wix, Squarespace, WordPress or Shopify, use the web checker (https://nate-dawg-519.github.io/shipseo/check/): paste your address and get a plain-English to-do list with steps for your builder, plus a ready-to-send message for anything only your platform or web designer can change. If your site is code in a Git repo, `/shipseo` in Claude Code, Cursor or Codex makes the fixes and opens one verified pull request.

The first run on my own site found 61 dead links and 333 leaked tracking tags, traced them to four lines in my build script, and fixed them. Two commercial tools had already been over that site. Neither had checked whether the links actually loaded.

The twenty-site run was meant to find out what my crawler assumed, and it did. It called Svelte's Discord redirect a broken link. It thought "zh-Hans" was not a language. It mangled any URL with the word "key" in it. It declared 104 Webflow pages dead because they send more response headers than Node is willing to read. All fixed, all written up next to the findings, because a tool that audits other people should publish its own mistakes.

It is free, open source, and only ever talks to the site you point it at. There is an allowlist in front of every request and the report lists every host it contacted. If you would rather just see the findings, there is a report mode that changes nothing. If you want the pull request, it runs inside Claude Code, Cursor or Codex.

Then I did the other half on one of them. 11ty.dev, the Eleventy docs, still had no canonical tag on any page when I re-crawled it this week. The fix is one line in one layout file, reusing a filter the site already has. ShipSEO rebuilt the site with it, re-crawled every URL, and 239 of 243 pages had it fixed, with nothing else in the output changed. That pull request is open now, and the before and after is its description.

If you work on one of the other nineteen, the PR is yours for the asking.

Link in the first comment.

## First comment

Repo and the full twenty-site table: https://github.com/nate-dawg-519/shipseo

The 11ty.dev pull request: https://github.com/11ty/docs/pull/2424

Check your own site in the browser, no install: https://nate-dawg-519.github.io/shipseo/check/

The write-up with every number and what was checked by hand: https://github.com/nate-dawg-519/shipseo/blob/main/docs/proof/20-sites.md

## Notes

- The "Raspberry Pi" detail does more work than it looks; keep it.
- If someone from a listed company replies, answer within the hour and offer the PR publicly. That reply is worth more than the post.
- Do not post the landing page link; LinkedIn's preview of GitHub repos is fine and the repo converts better for this audience.
