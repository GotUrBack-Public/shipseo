# The web checker

A free, paste-a-URL version of `shipseo check` at <https://nate-dawg-519.github.io/shipseo/check/>.

- **Page:** `site/check/index.html` and `site/assets/check.js`, served by GitHub Pages.
- **API:** `web/server.ts`, a small Node server with no dependencies beyond ShipSEO itself, built into a container by the `Dockerfile`.

The page stays in its "not switched on yet" state until the `shipseo-api` meta tag in `site/check/index.html` holds the API's address.

## How a check runs

1. The visitor pastes a URL and passes Cloudflare Turnstile.
2. The page sends `POST /check` with `{"url": "...", "token": "..."}`.
3. The API checks the input (domain names only, ports 80 and 443), the opt-out list, the Turnstile token and the rate limits.
4. A site checked in the last 15 minutes gets the cached report. A site being checked right now is joined, not crawled twice.
5. Otherwise the API runs `audit()` in public network mode with web limits and streams progress as server-sent events, then a `result` event with the report, or an `error` event.

## Limits

| What | Default | Setting |
| --- | --- | --- |
| Pages per check | 100 | `SHIPSEO_WEB_MAX_PAGES` |
| Requests at once per check | 4 | `SHIPSEO_WEB_CONCURRENCY` |
| Time per check | 45 s | `SHIPSEO_WEB_TIME_LIMIT_S` |
| Linked URLs status-checked | 300 | `SHIPSEO_WEB_MAX_LINK_CHECKS` |
| Crawls at once | 2 | `SHIPSEO_WEB_MAX_IN_FLIGHT` |
| Fresh checks per visitor | 3 an hour, 10 a day | `SHIPSEO_WEB_PER_HOUR`, `SHIPSEO_WEB_PER_DAY` |
| Fresh checks in all | 50 a day (counted in memory, so it restarts with the instance) | `SHIPSEO_WEB_GLOBAL_DAY` |
| Report cache per site | 15 min | `SHIPSEO_WEB_CACHE_MIN` |

## Safety

- **Public network mode.** No internal, private, link-local (cloud metadata), carrier-grade NAT or multicast address, for the named site as well as for anything it links or redirects to. Only http and https on ports 80 and 443. Each socket connects to the address that was checked at connect time, so DNS rebinding cannot swap in an internal address.
- **robots.txt.** If robots.txt disallows the start URL for ShipSEO (or `*`), the check is refused before any page is fetched. Pages disallowed for ShipSEO are skipped.
- **No paid providers, no keys.** Deep mode is off and the crawl gets an empty environment.
- **Privacy.** Visitors are counted by a salted SHA-256 of their address; the salt is random and lives only in memory. Reports live in memory for 15 minutes. Logs hold counts, not sites or visitors.

## Settings

| Variable | Needed | Meaning |
| --- | --- | --- |
| `TURNSTILE_SECRET` | Yes | Cloudflare Turnstile secret key. The server refuses to start without it unless `SHIPSEO_WEB_NO_TURNSTILE=1` (local testing only). |
| `TURNSTILE_HOSTNAMES` | No | Hostnames a token may come from. Default `nate-dawg-519.github.io`. |
| `ALLOWED_ORIGINS` | No | Browser origins allowed to call the API. Default `https://nate-dawg-519.github.io`. |
| `TRUST_PROXY_HOPS` | No | Proxies that append to `X-Forwarded-For`. Default 1, right for Cloud Run. Use 0 when nothing sits in front. |
| `SHIPSEO_OPTOUT` | No | Comma-separated domains never to check (subdomains included). |
| `PORT` | No | Default 8080. Cloud Run sets it. |
| `SHIPSEO_WEB_ALLOW_PRIVATE` | Never in production | `1` lets the crawler reach private addresses and any port, for local testing. |

## Run it locally

```sh
npm ci
npm run web                     # API on :8080, Turnstile off, local only
cd site && python3 -m http.server 8090
# open http://localhost:8090/check/?api=http://localhost:8080
```

To check a local site such as `http://127.0.0.1:8090/`, start the API with `SHIPSEO_WEB_ALLOW_PRIVATE=1` and `ALLOWED_ORIGINS=http://localhost:8090`.

## Deploy to Google Cloud Run at no cost

The aim is that the checker never costs anything. Three layers make that hold:

1. **It is sized to stay inside the free tier.** One instance at most, none while idle, CPU billed only while a check runs, no start-up boost. The app allows 50 fresh checks a day in all, 45 seconds each: at most about 68,000 of the 180,000 free vCPU-seconds and 34,000 of the 360,000 free GiB-seconds a month. Images and uploaded source are cleaned up so storage stays inside the Artifact Registry and Cloud Storage free tiers.
2. **It runs in `us-central1`.** Tier 1 Cloud Run prices, and Cloud Storage's always-free tier only covers US regions, which is where `--source` deploys keep the upload.
3. **A kill switch turns billing off at 1p.** A budget on this project reports its cost after credits (free-tier use nets to zero) to Pub/Sub several times a day. A small function (`deploy/cloud-run/billing-cap/`) unlinks the project from billing as soon as that cost reaches 0.01 in your billing currency. Everything in the project stops and nothing more can be charged.

The honest small print: Google's budget reports run a few hours behind, so if someone hammered the service hard enough to leave the free tier, a few pence could build up before the switch trips. If the switch ever trips, the checker goes offline (the page says it cannot reach the checker) until you re-link billing in the console. Outbound traffic has a 1 GiB a month free allowance within North America; a 100-page check sends well under 1 MB, and most sites sit behind North American CDN edges, so it is expected to stay inside.

### One-time setup (about 20 minutes)

1. **Turnstile.** Cloudflare dashboard > Turnstile > Add widget. Hostname `nate-dawg-519.github.io`, mode Managed. Keep the site key and the secret key. Free.
2. **Google Cloud project.** Create a new project just for this (the kill switch turns off the whole project), and link a billing account. A card is needed even for the free tier.
3. **Kill switch first**, from the repository root with the gcloud CLI signed in:

   ```sh
   PROJECT=your-project-id bash deploy/cloud-run/billing-cap.sh
   ```

   It creates the budget, the topic and the function, tests the function with a fake over-budget message in dry-run mode, and only then arms it.
4. **Deploy the checker:**

   ```sh
   PROJECT=your-project-id bash deploy/cloud-run/deploy.sh
   ```

   It asks for the Turnstile secret once (kept in Secret Manager, inside its free tier), deploys with the free-tier settings, and prints the service URL.
5. **Switch the page on.** Put the service URL in the `shipseo-api` meta tag and the Turnstile site key in `shipseo-turnstile-sitekey`, in `site/check/index.html`, and merge. Pages redeploys on its own.

Run `deploy.sh` again to ship a new version. To check costs, open Billing > Reports and filter to the project; it should read 0.00.
