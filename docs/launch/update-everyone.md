# Update post: ShipSEO for everyone

For replying to the r/TechSEO thread (as an edit to the post or a top-level comment), and as the r/webdev Showoff Saturday follow-up. Not posted anywhere yet.

## Comment / edit

Thanks for all the feedback, it changed the tool. What shipped:

- **Copy-paste fixes for non-developers.** Several of you pointed out that a pull request is no use to a plumber on Wix. The web checker now turns every finding into a plain-English step for the platform the site is built on (Wix, Squarespace, WordPress with Yoast, Rank Math or AIOSEO, Shopify, Webflow, GoDaddy), detected automatically. Where only the platform or a web designer can change something, it writes the support message for you. Copy the whole list or download it as text. The CLI writes the same thing to `fixes.md`.
- **Severity by context.** A missing canonical is now low when the site has no parameter or duplicate URLs, and medium when it does. A hreflang set without a self-reference is now high.
- **Two new sitemap checks:** lastmod values that are not W3C Datetime (a time without a time zone is the usual one), and curly quotes in the sitemap XML.
- **gov.uk correction.** I said the noindex and the sitemap disagreed without saying which was wrong. The noindex on tribunal decisions is almost certainly deliberate, so the sitemap is the bug. The write-up now says so.

Who it is for, plainly: if you edit your site in a builder, use the web checker: https://nate-dawg-519.github.io/shipseo/check/ . If your site is code in a repo, the agent skill fixes it and opens one verified PR. Same 58 checks either way.

Keep it coming.
