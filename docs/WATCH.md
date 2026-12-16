# Watch mode: ShipSEO in GitHub Actions

Checks your site on every pull request and push, comments the before/after table on the PR, and fails the job when a deploy introduces a new finding at or above a severity you choose. It runs on your own GitHub Actions minutes. The only network traffic is to your site (and npm, to fetch ShipSEO).

## Add it

Create `.github/workflows/shipseo.yml`:

```yaml
name: ShipSEO
on:
  pull_request:
  push:
    branches: [main]
jobs:
  seo:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v7
      - uses: nate-dawg-519/shipseo@v1
        with:
          url: https://your-site.com
          fail-on: critical
```

> **Which tag:** `@v1` follows every 1.x release and runs the newest 1.x CLI, with no breaking changes before 2.0. To pin an exact version, use a release tag such as `@v1.0.0` (what `shipseo init` writes); the Action then runs that exact CLI version.

`shipseo init https://your-site.com` writes this file, with the URL filled in, plus `.shipseo.json` holding the same defaults for local runs (`--fail-on high` and `--profile news` carry through). `shipseo watch` prints the block without writing anything.

## Deploy previews

On pull requests you usually want to check the preview build, not production. Most hosts expose the preview URL to Actions:

```yaml
      - uses: nate-dawg-519/shipseo@v1
        with:
          url: ${{ steps.deploy.outputs.url }}   # Cloudflare Pages, Vercel and Netlify deploy actions all set an output like this
```

## The baseline

The action compares each run against `shipseo/before.json` in the repo. The first run creates one and only reports. Commit that file (it is the output of `shipseo check` on your live site) and every later run diffs against it: fixed, still open, new, borderline.

Commit `shipseo/history.jsonl` alongside it and each report also says what changed since the last recorded run. To add real-user Core Web Vitals, pass a key from your repo secrets on the step (`env: SHIPSEO_CRUX_KEY: ${{ secrets.SHIPSEO_CRUX_KEY }}`).

To refresh the baseline after a batch of fixes: `npx shipseo check https://your-site.com` locally and commit the new `shipseo/before.json`.

## Inputs

| Input | Default | What it does |
|---|---|---|
| `url` | required | Site or preview URL to check |
| `fail-on` | `critical` | Fail on new findings at or above this: `critical`, `high`, `medium`, `low`, `none` |
| `baseline` | `shipseo/before.json` | Where the baseline lives |
| `max` | `500` | Page limit |
| `comment` | `true` | Comment on the PR (needs `pull-requests: write`) |
| `version` | `latest` | Pin a shipseo version |

Outputs: `findings`, `new`, `fixed`, `report` (path to the Markdown report). The report and JSON are also uploaded as a workflow artifact named `shipseo-report`.

## What "new" means

A finding counts as new when its check id and URL were not in the baseline. Length and word-count checks that flip within a few units of their threshold are reported as borderline and never fail the build.
