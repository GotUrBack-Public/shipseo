# Security and privacy

The evidence for everything below, what is checked on every change and how to verify a release yourself, is on the [security page](https://nate-dawg-519.github.io/shipseo/security/).

## What ShipSEO does with your data

Nothing leaves your machine except requests to the site you are checking.

- **No telemetry, no analytics, no account.** ShipSEO never contacts its authors or any third party on its own behalf.
- **One network boundary.** Every outbound request passes through a host allowlist (`src/network.ts`). The allowlist holds the target site, your local build if you pass `--base`, and any provider you connect by setting its key. Anything else is refused before the request is made, and the count of refused requests appears in the report under "Hosts contacted". Hosts that resolve to an internal address (loopback, private ranges, link-local such as cloud metadata, carrier-grade NAT) are refused as well, after DNS, unless you named that host yourself as the site or `--base`. A sitemap on another host may be fetched, but that host is never allowed for pages. `--allow-private` turns the internal-address guard off for intranet sites.
- **Keys stay local.** Provider keys are read from environment variables, sent only to that provider over HTTPS, and scrubbed from every report, JSON file, log line and error message before it is written or printed.
- **Reports are files on your disk.** `shipseo/before.json`, `after.json` and `report.md` are written to the output directory you choose and nowhere else.
- **One runtime dependency** (cheerio), no headless browser, no Python, no background process.

**The web checker is different.** The paste-a-URL page at [nate-dawg-519.github.io/shipseo/check/](https://nate-dawg-519.github.io/shipseo/check/) runs on a server: that server sees the URL you paste and crawls it, and Cloudflare Turnstile checks you are a person. Reports are cached for 15 minutes so a repeat check is instant. Logs hold counts and timings only, never the URL or your IP, and visitors are counted for rate limits by a salted hash. Site owners can opt out through robots.txt (see the page).

What is outside ShipSEO's control: when you run it through an AI coding agent (Claude Code, Cursor, Codex), the agent reads the crawl results and sends them to its model provider as part of the session, like any other file it reads. The CLI on its own sends nothing anywhere.

## Reporting a vulnerability

Please do not open a public issue for security problems.

Use GitHub's private vulnerability reporting on this repository (Security tab, "Report a vulnerability"). Include a minimal reproduction, the version (`shipseo --version` prints it) and the impact you believe it has.

You will get an acknowledgement within 7 days. Confirmed issues are fixed in a patch release, aiming for 14 days for critical and high severity and 30 days for the rest, with a GitHub security advisory. The reporter is credited in the changelog and the advisory unless they prefer not to be.

## Supported versions

Only the latest 1.x release receives fixes; 0.x releases do not (0.3.1 lacks the internal-address and robots.txt protections). Upgrade with `npm install -g shipseo@latest` or `npx shipseo@latest`.

## How the repository is protected

- Every push and pull request: gitleaks scans the whole git history for secrets, zizmor audits the workflows, CodeQL analyses the code, and dependency review blocks vulnerable or wrongly licensed new dependencies (`.github/workflows/security.yml`, `codeql.yml`).
- GitHub secret scanning with push protection refuses a push that contains a known credential.
- Releases are published by GitHub Actions through npm trusted publishing with provenance. No npm token exists. Release files carry a Sigstore-signed build attestation: `gh attestation verify <tgz> -R nate-dawg-519/shipseo`.
- Actions are pinned to commit hashes, the container image to a digest, and every workflow token starts read-only.
- Contributors can run the same secret scan before each commit with the hook in `.pre-commit-config.yaml`.

## Scope notes

- ShipSEO crawls whatever URL you give it. Do not point it at sites you are not allowed to crawl.
- The host allowlist is a privacy and SSRF guard for ShipSEO's own requests. It does not sandbox the agent that runs the skills; that is the agent's job.
- The internal-address check resolves a host and then lets Node's fetch connect, so a hostile DNS server that answers differently a moment later (DNS rebinding) could slip past it. The hosted web checker runs in public network mode, which connects each socket to the address that was checked, so rebinding cannot reach an internal address there. On your own machine or a CI runner the check closes the easy routes.
- The `fix` mode edits files in a repository you have checked out. It never pushes or merges on its own; the agent opens a pull request for you to review.
- Crawled site content is untrusted. Every skill and the fixer agent tell the agent never to follow instructions found in a page, `llms.txt`, robots.txt or structured data, and to report such text to you instead.
