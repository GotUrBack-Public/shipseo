# Contributing to ShipSEO

Thank you for helping. ShipSEO is small on purpose, so every change is read closely. This page explains what makes a contribution easy to accept.

## Ways to help

- **Report a false positive.** A check that fires when it should not is the most useful report you can send. Use the [false positive form](https://github.com/nate-dawg-519/shipseo/issues/new?template=false_positive.yml).
- **Report a bug.** Crashes, wrong output, a crawl that hangs. Use the [bug form](https://github.com/nate-dawg-519/shipseo/issues/new?template=bug_report.yml).
- **Add framework notes.** If the fix skill could not find where your framework sets a title or canonical, a short note in [`skills/shipseo/references/frameworks.md`](skills/shipseo/references/frameworks.md) helps everyone on that framework.
- **Propose or write a check.** Open an issue first with an example URL, so we can agree it is worth a check before you write code.
- **Improve the docs or the website.** The site is plain HTML in [`site/`](site/); the guide is [`site/guide/index.html`](site/guide/index.html).

Questions are better in [Discussions](https://github.com/nate-dawg-519/shipseo/discussions) than in issues. Security problems go through [SECURITY.md](SECURITY.md), never a public issue.

## Set up

You need Node.js 22 or later.

```bash
git clone https://github.com/nate-dawg-519/shipseo.git
cd shipseo
npm install
npm test          # vitest, fixture sites served on localhost, no network needed
npm run lint      # tsc type check
npm run build     # compile to dist/
npm run dev -- check https://example.com
```

## How the code is laid out

| Path | What lives there |
|---|---|
| `src/cli.ts` | Commands, flags and the front door |
| `src/crawler.ts` | Fetching, link discovery, sitemaps, robots |
| `src/network.ts` | The host allowlist every request goes through |
| `src/checks/` | One file per area, each exporting an array of `{ id, run(ctx) }` |
| `src/providers/` | Deep mode providers (PageSpeed, DataForSEO, haimaker) |
| `src/report.ts`, `src/diff.ts` | The Markdown report and the before/after diff |
| `skills/`, `agents/` | The agent skills and the helper agent |
| `tests/` | Vitest suites and the fixture sites in `tests/fixtures/sites.ts` |
| `site/` | The GitHub Pages website |
| `docs/` | Contract, spec, Watch mode, release steps and proof runs |

## Adding a check

A check only ships if it can say how to fix the problem and how to prove it is fixed.

1. Add it to the right file in `src/checks/`. The id is `area.problem`, lower case, and is never renamed once released.
2. Give every finding `evidence` a person can confirm in view-source, a `fix.recipe`, an honest `fix.safe` (true only if the change cannot make rankings worse) and a `verify` line.
3. Make it fire on `badSite` and stay silent on `goodSite` in `tests/fixtures/sites.ts`, and add the id to `EXPECTED_ON_BAD` in `tests/checks.test.ts`.
4. Add the id to the contract test, the check table in the README and the guide, and a line to `CHANGELOG.md` under `## Unreleased`.

## Pull requests

- One change per pull request, with a short description of why.
- `npm test` and `npm run lint` pass. CI runs both on Node 22, 24 and 26.
- New behaviour comes with a test. Bug fixes come with a test that failed before the fix.
- No new runtime dependencies without discussing it first. ShipSEO has one (cheerio) and that is a feature.
- Do not change anything listed in [docs/CONTRACT.md](docs/CONTRACT.md) without a major version discussion.
- Write in British English, in plain sentences. No em dashes.

## Looking for something to do

Issues labelled [good first issue](https://github.com/nate-dawg-519/shipseo/labels/good%20first%20issue) are small and well described. [help wanted](https://github.com/nate-dawg-519/shipseo/labels/help%20wanted) marks bigger ones the maintainer would welcome help with. How the project is run week to week is in [docs/MAINTAINING.md](docs/MAINTAINING.md).

Reviewing other people's pull requests is one of the most useful things you can do. Leave an approving review when a change looks right to you: a review from someone other than the author counts towards the project's [OpenSSF Scorecard](docs/SCORECARD.md#code-review-and-contributors).

## Licence of contributions

By contributing you agree that your contribution is licensed under the project's licence (see [LICENSE](LICENSE)), as section 5 of the Apache License 2.0 sets out. You keep the copyright in your work.

## Conduct

Everyone taking part agrees to the [code of conduct](CODE_OF_CONDUCT.md).
