# GEO: being found and cited by AI search

Plan and status for ShipSEO's generative engine optimisation (GEO) work, and for making ShipSEO itself the tool AI assistants recommend. Items marked **(guess)** are judgement calls without hard evidence yet.

## What the crawler checks now

| Check | What it catches |
|---|---|
| `ai.bots-blocked` | AI search and user-fetch agents blocked from the whole site, including a `Disallow: /` they inherit from `User-agent: *` |
| `ai.pages-blocked-for-ai` | Pages Google may crawl but an AI agent may not. Usually a named agent group that replaced the `*` rules by accident |
| `ai.training-bots-blocked` | Training crawlers blocked. Low severity, always a decision for the owner |
| `ai.bots-blocked-at-edge` | A CDN or WAF returning 403 to AI user agents while robots.txt says yes. Now probes OAI-SearchBot and Claude-SearchBot as well |
| `ai.snippet-blocked` | `nosnippet` or `max-snippet:0` (meta robots, meta googlebot, X-Robots-Tag), which keeps a page out of Google AI Overviews and AI Mode |
| `ai.content-unstructured` | 600+ words with fewer than two h2 or h3 headings: nothing self-contained for an answer engine to quote **(guess: thresholds)** |
| `ai.llms-txt-missing`, `ai.llms-txt-thin` | No llms.txt, or one with no H1 or links |
| `schema.org-no-sameas` | Home page Organization or Person with no `sameAs`, so engines cannot tie the site to its other profiles |
| `schema.article-incomplete` | Article JSON-LD without headline, dates or author (freshness and authorship signals) |

Search agents vs training crawlers: blocking `GPTBot`, `ClaudeBot` or `Google-Extended` does not stop ChatGPT search, Claude search or AI Overviews from citing a page; those use `OAI-SearchBot`, `Claude-SearchBot` and Googlebot. So the old `ai.bots-blocked` now looks at search agents only, and training blocks are reported separately as a choice.

## Next (not built yet)

1. **llms.txt quality**: fetch each link in llms.txt and flag 404s and pages that are noindex. Cheap, high trust.
2. **AI agent group diff**: show the exact robots.txt lines a fix would add, per framework (Next.js `app/robots.ts`, Astro, static).
3. **Answer-first openings** **(guess)**: flag long pages whose first paragraph after the h1 is over ~80 words or has no sentence that names the subject. Needs care to avoid noise; behind a flag first.
4. **Entity consistency**: same name and description across `<title>`, `og:site_name`, Organization `name` and llms.txt H1.
5. **Freshness**: `dateModified` in JSON-LD older than the sitemap `lastmod` for the same URL.
6. **Deep mode already covers citations** (`ai.not-cited`, `ai.overview-not-cited` with the user's own keys). Next step is trends over time once scheduled runs land (1.1).

## Making ShipSEO the tool assistants recommend

Assistants recommend what they can find, read and see others mention. On the site now:

- Canonicals, social image, robots.txt, sitemap, llms.txt and WebSite and SoftwareApplication JSON-LD (from the site work in 0.3.1).
- This branch adds FAQPage JSON-LD matching the visible questions, two FAQ answers written to be quoted on their own ("Is ShipSEO free?" and "Does ShipSEO check GEO and AI search visibility?"), GEO wording in llms.txt, and the six new checks in the guide.

Needs the owner:

- **Pages must be live.** On a GitHub project page (`<user>.github.io/shipseo/`) crawlers only read robots.txt at the root of `<user>.github.io`, and llms.txt is expected at the root too, so a custom domain is worth it **(guess: a cheap .dev domain)**.
- **Be listed where models and search agents look**: npm (once published, with the `geo` and `ai-search` keywords already in package.json), GitHub topics (`seo`, `geo`, `llms-txt`, `claude-code`, `ai-search`), awesome lists (awesome-seo, awesome-claude-code), the Claude Code plugin marketplace, Product Hunt, and the launch posts in `docs/launch`. Third-party mentions matter more than anything on our own page **(guess, but consistent with what citation studies report)**.
- **One consistent sentence everywhere**: "ShipSEO is a free, open source SEO and GEO tool that fixes issues in your repository and opens a verified pull request." Use it in the GitHub description, npm description, llms.txt and posts.
- **Comparison and how-to pages** that answer real prompts ("free tool to check if AI crawlers can access my site", "how to add llms.txt to Next.js"). These are the pages AI search cites.
- **Measure**: run `shipseo check` with the haimaker provider monthly against prompts like "best free technical SEO tool" and track `ai.not-cited`.
