# The ShipSEO contract

What stays stable from 1.0 onwards. Anything here changes only in a major version. Everything not listed is free to change in a minor release.

A schema test (`tests/contract.test.ts`) fails the build if the shapes below drift.

## Check ids

A check id is `area.problem`, lower case, and once released it is never renamed or reused for a different meaning. A check may be removed in a major version only. New checks may be added in any minor version.

Released ids are listed by `shipseo checks` and enumerated in `tests/contract.test.ts`.

## Finding

Every finding, from the crawler or a deep provider, has exactly these required fields:

```json
{
  "id": "links.broken-internal",
  "severity": "high",
  "url": "https://example.com/page/",
  "evidence": "A sentence a person can check in view-source",
  "fix": { "kind": "links", "recipe": "What to change", "safe": true },
  "verify": "What a re-crawl checks"
}
```

- `severity` is one of `critical`, `high`, `medium`, `low`.
- `fix.kind` is one of `metadata`, `redirect`, `robots`, `sitemap`, `schema`, `links`, `content`, `html`.
- `fix.safe` is a boolean. `true` means the change cannot make rankings worse.
- Optional: `data` (object, check-specific, may change), `noindex` (boolean).

## The result file (`before.json`, `after.json`)

Top level: `shipseo` (version string), `context`, `findings` (array of Finding), `summary`, and optional `deep`.

`summary` always has `pages`, `findings`, `bySeverity` (object with the four severities), `safeFixes`, `durationMs`, and optional `partial` (string). A partial crawl is always declared there.

`context` always has `origin`, `fetchOrigin`, `startedAt`, `pages`, `robots`, `sitemap`, `linkStatus`, `crawl`, `profile`. `context.crawl` always has `mode` (`discover` or `recheck`), `max`, `hitMax`, `allowedHosts`, `refusedRequests`. Page records (`context.pages[]`) always have `url`, `requestedUrl`, `status`, `title`, `description`, `h1s`, `canonical`, `internalLinks`, `wordCount`, `inSitemap`. Other fields may be added.

`deep`, when present, has `budgetUsd`, `providers[]` (each with `provider`, `ran`, `requests`, `usdSpent`, `usdEstimated`, `findings`, `notes`), and `data`.

## Finding key

The key that `diff` and `attempted.json` use is `"<id> <url>"` with the trailing slash on the URL removed and single spaces. Hand-built keys are normalised the same way.

## CLI

Commands: `check` (alias `crawl`), `recheck`, `diff`, `trend`, `checks`, `connect`, `watch`, `init`, and the no-argument front door.

`.shipseo.json` in the working directory supplies defaults for `url`, `out`, `max`, `concurrency`, `delay`, `profile`, `budget`, `failOn`, `gsc`, `ignoreRobots` and `allowPrivate`. Flags win over the file. Keys may be added in a minor version, never renamed or removed.

Exit codes: `0` success, `1` usage or internal error, `2` origin unreachable with nothing written.

Flags listed in `shipseo --help` are stable; their defaults may change in a minor version if the change is noted in the changelog.

Output files: `<out>/before.json` and `<out>/report.md` from `check`; `<out>/after.json` and `<out>/report-after.md` from `recheck`.

## Diff output

`diff --json` returns `fixed`, `fixedElsewhere`, `stillOpen`, `new`, `borderline`, `notRechecked` (arrays of Finding) and `attempted` (number). The Markdown form starts with `## ShipSEO: <n> fixed, <n> still open, <n> new`.

## Network

The crawler contacts only the target site, the `--base` origin, the hosts of providers whose keys are set, and an off-site sitemap host named in robots.txt (for sitemap files only). This is enforced in code and listed in `context.crawl.allowedHosts`. Internal addresses (loopback, private, link-local, carrier-grade NAT, multicast) are refused after DNS unless they are the site or `--base` you named, or `--allow-private` is set. URLs that robots.txt disallows for ShipSEO are not fetched unless `--ignore-robots` is set.

## Environment variables

`SHIPSEO_*` names listed by `shipseo connect` are stable. `SHIPSEO_PROVIDER_BASE_<ID>` overrides a provider's base URL (for tests and proxies).

## GitHub Action

Inputs `url`, `fail-on`, `baseline`, `max`, `comment`, `version` and outputs `findings`, `new`, `fixed`, `report` are stable. `uses: nate-dawg-519/shipseo@v1` tracks the latest 1.x.

## Node.js

1.x supports every Node.js release line that is not yet end of life, starting from 22. When a line reaches end of life, the next minor release may stop supporting it, and the changelog says so. Node 22 reaches end of life in April 2027.

## Skills

Skill names `shipseo`, `shipseo-audit`, `shipseo-fix`, `shipseo-verify` and the agent `shipseo-fixer` are stable. Their instructions may change freely.
