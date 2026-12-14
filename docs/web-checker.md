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
| Time per check | 60 s | `SHIPSEO_WEB_TIME_LIMIT_S` |
| Linked URLs status-checked | 300 | `SHIPSEO_WEB_MAX_LINK_CHECKS` |
| Crawls at once | 2 | `SHIPSEO_WEB_MAX_IN_FLIGHT` |
| Fresh checks per visitor | 3 an hour, 10 a day | `SHIPSEO_WEB_PER_HOUR`, `SHIPSEO_WEB_PER_DAY` |
| Fresh checks in all | 300 a day | `SHIPSEO_WEB_GLOBAL_DAY` |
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

## Deploy to Google Cloud Run (free tier)

One-time setup, about 20 minutes. The free tier covers roughly 3,000 checks a month; the instance cap and budget alert stop a surprise bill.

1. **Turnstile.** In the Cloudflare dashboard, Turnstile > Add widget, hostname `nate-dawg-519.github.io`, mode Managed. Keep the site key and the secret key.
2. **Google Cloud project.** Create a project and link a billing account. Billing > Budgets & alerts: a £5 budget with email alerts.
3. **Deploy** from the repository root with the gcloud CLI:

   ```sh
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
   printf '%s' 'YOUR_TURNSTILE_SECRET' | gcloud secrets create turnstile-secret --data-file=-
   gcloud run deploy shipseo-check --source . --region europe-west2 \
     --allow-unauthenticated --max-instances 1 --concurrency 8 --timeout 120 \
     --cpu 1 --memory 512Mi --set-secrets TURNSTILE_SECRET=turnstile-secret:latest
   ```

   Give the Cloud Run service account the Secret Manager Secret Accessor role on `turnstile-secret` if the deploy asks for it.
4. **Switch the page on.** Put the service URL (`https://shipseo-check-….run.app`) in the `shipseo-api` meta tag and the Turnstile site key in `shipseo-turnstile-sitekey`, in `site/check/index.html`, and merge. Pages redeploys on its own.
5. **Check it.** `curl https://shipseo-check-….run.app/healthz` answers `{"ok":true}`; then run a check from the page.

Request billing (the default) means the instance only costs while a check runs. Every check after a quiet spell waits a few seconds for the container to start.
