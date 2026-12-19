# Releasing

## Checklist

1. Changes for users are written under `## Unreleased` in `CHANGELOG.md` as they land.
2. `npm run set-version -- X.Y.Z`. It sets the version everywhere it appears (`package.json`, the lock file, `src/version.ts`, the plugin, the four skills, the issue forms and the website) and turns `## Unreleased` into `## X.Y.Z`. `tests/version.test.ts` fails CI if any copy is missed.
3. Open a pull request, let CI pass, merge.
4. Tag `main` and push the tag: `git tag vX.Y.Z origin/main && git push origin vX.Y.Z`. Or, on GitHub, Releases, Draft a new release, type the new tag `vX.Y.Z` with target `main`, and publish it.
5. The Publish workflow (`.github/workflows/publish.yml`) does the rest, in two jobs. **build** checks the tag, `package.json`, `src/version.ts` and the changelog agree and that the tag is on `main`, runs `npm ci`, audit, lint, tests and build with a read-only token, and packs the tarball. **publish** runs in the `release` environment, never installs or runs dependency code, publishes that tarball with provenance, creates the GitHub release from the changelog section, and moves the major tag (`v1`) to the new release, so `uses: nate-dawg-519/shipseo@v1` runs the newest 1.x. `@v1.0.0` still runs exactly `shipseo@1.0.0`.
6. Redeploy the web checker so it runs the new version: in Cloud Shell, `PROJECT=shipseo-check-1215 bash deploy/cloud-run/deploy.sh` from a fresh clone (about two minutes).

Which number: a fix is a patch (1.0.1), anything new is a minor (1.1.0), and anything that breaks `docs/CONTRACT.md` is a major (2.0.0), which needs an issue first.

To rehearse without publishing, run the Publish workflow by hand from the Actions tab with "dry-run" ticked (the default).

## npm authentication

The workflow works with either of these. Trusted publishing is preferred: no long-lived secret to leak or rotate.

- **Auth:** npm trusted publishing only (set up 19 Dec 2026, from 1.0.1). On npmjs.com, package `shipseo`, Settings, Trusted Publisher: GitHub Actions, owner `nate-dawg-519`, repository `shipseo`, workflow `publish.yml`, environment `release`, npm publish allowed. Publishing access requires two-factor and disallows tokens, so there is no npm token to leak. If the workflow file or the environment is ever renamed, update the trusted publisher first or the publish fails. Provenance statements are added automatically.

## Release notes

The GitHub release for each version is the matching section of `CHANGELOG.md`, so write the notes there.
