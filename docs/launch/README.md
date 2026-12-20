# Launch posts

Three versions of the same story for three rooms. Post them once 1.0.0 is on npm (the posts say ShipSEO honours robots.txt and refuses internal addresses, and 0.3.1 does neither) and the 11ty.dev pull request is open ([11ty/docs#2424](https://github.com/11ty/docs/pull/2424), already linked in all three files), in this order: Hacker News first (morning UK, so it catches the US waking up), Reddit an hour later, LinkedIn that afternoon. Every number comes from [`docs/proof/20-sites.md`](../proof/20-sites.md); if the sites have changed by launch day, re-run and update both. The 20-site numbers are from late October; the 11ty.dev numbers are from a fresh crawl on 11 December 2026 ([`docs/proof/README.md`](../proof/README.md)).

Link to use everywhere: the GitHub repo, not the landing page. People on HN and Reddit want the code; the landing page is for people who arrive from search later.

- [`hn.md`](hn.md): Show HN title and the first comment. Short, specific, admits what went wrong.
- [`reddit.md`](reddit.md): for r/SEO, r/webdev and r/TechSEO (one at a time, a day apart; the same text on the same day gets removed). Longer, more practical, answers the "yet another audit tool" objection up front.
- [`update-everyone.md`](update-everyone.md): the follow-up after launch feedback: copy-paste fixes for Wix, Squarespace, WordPress and Shopify, severity by context, new sitemap checks, the gov.uk correction.
- [`linkedin.md`](linkedin.md): for your own feed. The story, no bullet lists, ends with the ask.

Replies you will get, and the honest answers:

- "Screaming Frog already does this." It finds the same things. It does not fix them, rebuild, re-crawl and open a pull request. If you are happy doing that part by hand, Screaming Frog is excellent.
- "Why would I let an AI edit my site?" You do not have to. `shipseo check` is a report and changes nothing. Fix mode runs in your own coding agent, in a branch, and the PR only opens after a re-crawl of the local build shows the finding gone and nothing new broken. You review it like any other PR.
- "Does it phone home?" No. Host allowlist in the crawler, the report lists every host contacted, no telemetry, no account. `SECURITY.md`.
- "Half of these findings are trivial." Yes. The report says so: it leads with what is safe to ship today, then what needs a decision, then low priority. 543 findings on docs.github.com is seven rows in the first table, three of which are one template edit.
- "You crawled my site without asking." 150 pages per site, eight requests in flight at most, an identifying user agent (`ShipSEO/0.3.0` with the repo URL), no repeat visits. That run used 0.3.0, which did not skip robots.txt-disallowed URLs; ShipSEO now does by default and reads the sitemap check from the files instead. Happy to remove any site from the write-up on request.
