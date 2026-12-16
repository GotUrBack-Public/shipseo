# Releasing

## Checklist

1. `npm test` green, `npm run build` clean.
2. Version in every place it appears: `package.json` (and `package-lock.json` via `npm install --package-lock-only`), `src/version.ts`, `.claude-plugin/plugin.json`, the four `skills/*/SKILL.md`, the footer of `site/index.html`, the header and footer of `site/guide/index.html`, `softwareVersion` in the home page JSON-LD, and the pinned `uses: nate-dawg-519/shipseo@vX.Y.Z` examples in `README.md`, `docs/WATCH.md`, `site/index.html` and `site/guide/index.html` (`shipseo init` and `shipseo watch` print the current version by themselves). `grep -rn "1\.0\.0" --include=*.json --include=*.ts --include=*.md --include=*.html . | grep -v node_modules` should list only those and the changelog.
3. `CHANGELOG.md` has a `## X.Y.Z` heading for the version. The release notes on GitHub are taken from that section.
4. Merge to `main`, then tag and push the tag: `git tag vX.Y.Z origin/main && git push origin vX.Y.Z`. Or, on GitHub, Releases, Draft a new release, type the new tag `vX.Y.Z` with target `main`, and publish it: that creates the tag, and the workflow fills in the notes from the changelog.
5. The Publish workflow (`.github/workflows/publish.yml`) does the rest, in two jobs. **build** checks the tag, `package.json`, `src/version.ts` and the changelog agree and that the tag is on `main`, runs `npm ci`, audit, lint, tests and build with a read-only token, and packs the tarball. **publish** runs in the `release` environment, never installs or runs dependency code, publishes that tarball with provenance, then creates the GitHub release (or fills in the notes of one made on the Releases page). The Watch Action runs the CLI version that matches the tag users pin (`@v1.0.0` runs `shipseo@1.0.0`, `@v1` runs the newest 1.x), or the newest release when they use a branch.
6. Move the `v1` tag (from 1.0.0 onwards) so `uses: nate-dawg-519/shipseo@v1` tracks the latest 1.x: `git tag -f v1 && git push -f origin v1`.

To rehearse without publishing, run the Publish workflow by hand from the Actions tab with "dry-run" ticked (the default).

## npm authentication

The workflow works with either of these. Trusted publishing is preferred: no long-lived secret to leak or rotate.

- **First publish (once):** npm will only let you set up a trusted publisher for a package that already exists. Either publish 0.3.1 from your own machine (`npm login`, then `npm publish --access public` on a clean checkout of the tag), or create a granular access token on npmjs.com with publish rights and two-factor bypass, save it as an `NPM_TOKEN` secret of the `release` environment (Settings, Environments, release; the first Publish run creates the environment if it is missing), and push the tag. A repository secret also works, but an environment secret is only visible to the publish job.
- **Trusted publishing (from then on):** on npmjs.com, package `shipseo`, Settings, Trusted Publisher, GitHub Actions: owner `nate-dawg-519`, repository `shipseo`, workflow `publish.yml`, environment `release`. Then delete the `NPM_TOKEN` secret and, under Publishing access, require two-factor and disallow tokens. Provenance statements are added automatically once the repository is public.

## Release notes

The GitHub release for each version is the matching section of `CHANGELOG.md`, so write the notes there.

## Release notes: 1.0.0 (template)

The changelog section, plus: link to the first merged or open proof pull request on a site people recognise, the sentence "The contract is now frozen: nothing in `docs/CONTRACT.md` changes before 2.0", and whatever the first week of outside use changed.
