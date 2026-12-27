# Maintaining ShipSEO

How ShipSEO is kept healthy with about half an hour a week. Most of it is automated; this page is the part that is not.

## Every week (Monday, about 30 minutes)

1. **Dependabot.** Merge its pull requests once CI is green. Development packages are grouped, and every update waits seven days after its release before it is offered, so skipping a week is fine. A major bump of TypeScript, Node types or an Action gets a quick read of its release notes first.
2. **Issues.** False positive reports first: reproduce with the URL given, add a fixture that keeps the check silent, fix, and ship a patch. Label new issues (`bug`, `false positive`, `good first issue`, `help wanted`). Close what [SUPPORT.md](../SUPPORT.md) says is out of scope, politely, with a link.
3. **Discussions.** Answer, or turn a real bug into an issue.
4. **Security.** Check Security for private reports, Dependabot alerts and Scorecard results. Private reports get an answer within 7 days ([SECURITY.md](../SECURITY.md)).

## Security audit exceptions

CI and the publish workflow run `node scripts/audit.mjs`: `npm audit` at moderate and above, except for advisories listed in `.github/audit-allowlist.json`. Each entry names the package and the advisory, and the file says why it is there and when it must come out. Add one only with the owner's agreement, and only when no compatible fix exists and ShipSEO has its own guard. In the weekly check, see whether the reason still holds: today, whether cheerio works with domutils 4.1 or later. When it does, upgrade, empty the list and make sure the audit passes.

## Releases

A fix gets a patch release as soon as it is merged; new checks and features go out roughly monthly as a minor. The steps are in [RELEASE.md](RELEASE.md): `npm run set-version -- X.Y.Z`, merge, push the tag. The workflow publishes to npm, makes the GitHub release and moves the `v1` tag. Then redeploy the web checker.

Never break [the contract](CONTRACT.md) in a 1.x release. If something in it has to change, open an issue, collect the changes, and ship them together as 2.0.

## Every quarter

- **AI crawlers and search guidance.** New AI user agents and changes to Google's guidance appear every few months. Update the lists in `src/crawler.ts` and the `ai.*` checks, with fixtures, and say so in the changelog.
- **Web checker.** Look at Cloud Run usage and the billing report for project `shipseo-check-1215`, the opt-out list, and the Turnstile analytics. The billing kill switch turns billing off at 1p if anything runs away; if it ever fires, the checker is down until billing is turned back on.
- **Node.js.** Check the [release schedule](https://github.com/nodejs/release#release-schedule). When a line reaches end of life, drop it from CI and `engines` in the next minor release (see the Node.js section of the contract). Node 22 ends in April 2027.
- **Proof.** Re-run the 20-site check once a year, or before a launch post quotes it.

## Accounts and access

- **GitHub:** the repository, Pages, the `release` environment (publishing), branch protection on `main`.
- **npm:** the `shipseo` package. Use trusted publishing (no token) and two-factor authentication; see [RELEASE.md](RELEASE.md#npm-authentication).
- **Google Cloud:** project `shipseo-check-1215`, the web checker and its billing kill switch.
- **Cloudflare:** the Turnstile widget for the web checker.

If you add a co-maintainer, give them GitHub triage or write access first. Publishing rights can wait until they have shipped a release with you.

## When you are away

Nothing breaks if a week is missed: Dependabot waits, the web checker caps itself, and SUPPORT.md says replies take about a week. For a longer break, pin an issue saying so.
