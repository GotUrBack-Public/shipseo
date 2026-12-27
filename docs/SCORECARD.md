# OpenSSF Scorecard: where each point comes from

The [Scorecard badge](https://scorecard.dev/viewer/?uri=github.com/nate-dawg-519/shipseo) read **7.7** on 20 December 2026 (commit e16ed8a). This page lists every check that is below 10, what has been done about it, and what only the maintainer can do. Nothing here fakes a result: a check that needs a second person stays low until there is one.

| Check | Score | What happens next | Who |
|---|---|---|---|
| Signed-Releases | ? | Fixed in the release workflow. Scores from the next release (1.1.0) | Automatic |
| Branch-Protection | ? | Done 20 December: `main` now has the "Protect main" ruleset, which Scorecard can read | Done |
| CII-Best-Practices | 0 | Done 20 December: [passing badge](https://www.bestpractices.dev/projects/18411), using the answers below | Done |
| SAST | 7 | Already done. Rises on its own as new pull requests merge | Automatic |
| Code-Review | 0 | Needs a second human reviewer. See [Code review and contributors](#code-review-and-contributors). Good first issues #24 to #28 are open | Maintainer and helpers |
| Contributors | 3 | Needs people from other organisations to land changes | Community |
| Maintained | 0 | The repository is under 90 days old. Scorecard ignores activity until then | Time (from 23 January 2027) |

## Signed-Releases

Scorecard looks at the files attached to the last five GitHub releases. Releases 0.3.1, 1.0.0 and 1.0.1 have no files attached, so there was nothing to score, which shows as `?`.

Since PR 19 the Publish workflow attaches the npm tarball and its Sigstore bundle (`.sigstore.json`) to every release. That earns a signed release. This change also attaches the same signed SLSA provenance as an in-toto envelope (`.intoto.jsonl`), which is what Scorecard needs for the full 10. Both files come from one `actions/attest-build-provenance` run, so they describe the exact tarball npm received, and both verify with:

```bash
gh attestation verify shipseo-1.1.0.tgz -R nate-dawg-519/shipseo
```

Nothing to do by hand. Push the `v1.1.0` tag as usual ([RELEASE.md](RELEASE.md)) and the next weekly Scorecard run picks it up.

## Branch-Protection

Done on 20 December (ruleset "Protect main"). The steps are kept here for reference.

`main` already had classic branch protection (CI on Node 22, 24 and 26 must pass, no force pushes, no deletion). Scorecard shows `?` because the token its workflow runs with is not allowed to read classic branch protection settings. Repository rulesets are readable with that token, so moving the same rules into a ruleset turns `?` into a real score, with no extra secret to store.

The ruleset below suits a solo maintainer who merges his own pull requests: every change goes through a pull request and green CI, and nobody, including the owner, can force push or delete `main`. It does not require an approving review, because nobody else can give one yet; that part of the score waits for a second reviewer (see below).

### On a computer

1. Open **github.com/nate-dawg-519/shipseo**, then **Settings**, then **Rules**, then **Rulesets**.
2. Click **New ruleset**, then **New branch ruleset**.
3. **Ruleset name:** `Protect main`. **Enforcement status:** Active.
4. **Bypass list:** leave it empty. (An empty list is what Scorecard counts as "applies to admins too". If you ever need to get past it in an emergency, switch the ruleset to Disabled for a minute and back again.)
5. **Target branches:** Add target, **Include default branch**.
6. Tick these rules:
   - **Restrict deletions**
   - **Block force pushes**
   - **Require a pull request before merging.** Set **Required approvals** to `0`. Tick **Dismiss stale pull request approvals when new commits are pushed**.
   - **Require status checks to pass.** Add `test (22)`, `test (24)` and `test (26)`. Optionally also add `analyse (javascript-typescript)` from CodeQL.
7. Click **Create**.
8. Go to **Settings**, **Branches**. The old rule for `main` can now be deleted, because the ruleset does the same job. (Keeping both is harmless if you prefer.)
9. Go to **Actions**, **Scorecard**, **Run workflow** to refresh the badge straight away.

### On a phone

The GitHub mobile app has no repository settings, so use the website:

1. Open **github.com/nate-dawg-519/shipseo/settings/rules** in your phone's browser and sign in if asked.
2. If the page squashes up, tap the browser's menu and choose **Request desktop site**.
3. Follow steps 2 to 9 above.

### When there is a second reviewer

Raise **Required approvals** to `1` and tick **Require review from Code Owners**. That lifts Branch-Protection to about 8 or 9 out of 10. Only do this once someone else can approve, or you will not be able to merge.

## CII-Best-Practices (OpenSSF Best Practices badge)

Done on 20 December: ShipSEO is [project 18411](https://www.bestpractices.dev/projects/18411) and has the passing badge. Keep the answers true as the project changes; the steps below are kept for reference.

1. Go to **[bestpractices.dev](https://www.bestpractices.dev/en)**, click **Get Your Badge Now**, and sign in with GitHub.
2. Choose **nate-dawg-519/shipseo** and submit. The site fills in a lot automatically.
3. Work through the **Passing** form with the answers below. Every "Met" has a link you can paste into the justification box.
4. When it says passing, copy the badge Markdown it gives you into the README next to the Scorecard badge. Scorecard notices on its next weekly run (5 points for passing; 7 and 10 for silver and gold later).

A few answers are about you personally (for example whether you know secure design principles). Answer those honestly yourself; the suggestions below are only a starting point.

### Basics

| Criterion | Answer | Justification to paste |
|---|---|---|
| description_good | Met | https://github.com/nate-dawg-519/shipseo#readme explains what it does: crawl, fix, re-crawl and ship SEO fixes as pull requests. |
| interact | Met | Issues, Discussions and pull requests on GitHub; see CONTRIBUTING.md and SUPPORT.md. |
| contribution | Met | https://github.com/nate-dawg-519/shipseo/blob/main/CONTRIBUTING.md |
| contribution_requirements | Met | CONTRIBUTING.md, "Pull requests" and "Adding a check": tests, lint, British English, one change per PR. |
| floss_license | Met | Apache-2.0, https://github.com/nate-dawg-519/shipseo/blob/main/LICENSE |
| floss_license_osi | Met | Apache-2.0 is OSI approved. |
| license_location | Met | LICENSE in the repository root. |
| documentation_basics | Met | README, the guide at https://nate-dawg-519.github.io/shipseo/guide/ and docs/. |
| documentation_interface | Met | CLI flags and JSON output are documented in the README and docs/CONTRACT.md. |
| sites_https | Met | GitHub, GitHub Pages and npm are all HTTPS only. |
| discussion | Met | GitHub Issues and Discussions, searchable and linkable. |
| english | Met | All documentation is in English. |
| maintained | Met | Active; releases 1.0.0 and 1.0.1 in December 2026. |

### Change control

| Criterion | Answer | Justification to paste |
|---|---|---|
| repo_public | Met | https://github.com/nate-dawg-519/shipseo |
| repo_track | Met | Git records who changed what and when. |
| repo_interim | Met | Every change lands through a pull request on main, between releases. |
| repo_distributed | Met | Git. |
| version_unique | Met | Each release has a unique SemVer version, tagged in git and published to npm. |
| version_semver | Met | SemVer; see docs/RELEASE.md and docs/CONTRACT.md. |
| version_tags | Met | Tags such as v1.0.1, https://github.com/nate-dawg-519/shipseo/tags |
| release_notes | Met | https://github.com/nate-dawg-519/shipseo/blob/main/CHANGELOG.md and the GitHub release notes. |
| release_notes_vulns | Met | Security fixes are listed in CHANGELOG.md with an advisory, as SECURITY.md promises. |

### Reporting

| Criterion | Answer | Justification to paste |
|---|---|---|
| report_process | Met | Issue forms: https://github.com/nate-dawg-519/shipseo/issues/new/choose |
| report_tracker | Met | GitHub Issues. |
| report_responses | Met | All issues so far have had a response (check this is true when you fill it in). |
| enhancement_responses | Met | Feature requests are answered in Issues and Discussions. |
| report_archive | Met | GitHub Issues are public and kept. |
| vulnerability_report_process | Met | https://github.com/nate-dawg-519/shipseo/blob/main/SECURITY.md |
| vulnerability_report_private | Met | GitHub private vulnerability reporting is switched on (Security tab, "Report a vulnerability"). |
| vulnerability_report_response | Met | SECURITY.md promises an acknowledgement within 7 days. No reports received so far. |

### Quality

| Criterion | Answer | Justification to paste |
|---|---|---|
| build | Met | `npm run build` (TypeScript compiler). |
| build_common_tools | Met | npm and tsc. |
| build_floss_tools | Met | Node.js, npm and TypeScript are all open source. |
| test | Met | `npm test` runs the Vitest suite, documented in CONTRIBUTING.md. |
| test_invocation | Met | `npm test`. |
| test_most | Met | Every check is tested against fixture sites that should and should not trigger it (tests/checks.test.ts). |
| test_continuous_integration | Met | https://github.com/nate-dawg-519/shipseo/actions/workflows/ci.yml runs on every push and pull request, Node 22, 24 and 26. |
| test_policy | Met | CONTRIBUTING.md: "New behaviour comes with a test. Bug fixes come with a test that failed before the fix." |
| tests_are_added | Met | Recent PRs (for example 19 and 20) added tests with their changes. |
| tests_documented_added | Met | Same CONTRIBUTING.md section. |
| warnings | Met | TypeScript `strict: true`; `npm run lint` type checks the CLI and the web checker in CI. |
| warnings_fixed | Met | CI fails on any type error. |
| warnings_strict | Met | strict mode is on. |

### Security

| Criterion | Answer | Justification to paste |
|---|---|---|
| know_secure_design | Your call | Suggested: Met, see https://nate-dawg-519.github.io/shipseo/security/ (host allowlist, least privilege workflows, internal address guard). |
| know_common_errors | Your call | Suggested: Met, CodeQL security-extended, zizmor and property tests cover the common errors for a TypeScript CLI and web service. |
| crypto_published, crypto_call, crypto_floss, crypto_keylength, crypto_working, crypto_weaknesses, crypto_pfs, crypto_password_storage, crypto_random | N/A | ShipSEO implements no cryptography and stores no passwords. It uses HTTPS through Node.js. |
| delivery_mitm | Met | Delivered through npm over HTTPS, with npm provenance and Sigstore attestations. |
| delivery_unsigned | Met | No hash is fetched over HTTP. |
| vulnerabilities_fixed_60_days | Met | No known unpatched vulnerabilities; `npm audit` runs in CI and in the release job. |
| vulnerabilities_critical_fixed | Met | As above. |
| no_leaked_credentials | Met | gitleaks scans the full history on every push (security.yml); no real secrets found in the 19 December audit. |

### Analysis

| Criterion | Answer | Justification to paste |
|---|---|---|
| static_analysis | Met | CodeQL (security-extended) on every push and pull request: .github/workflows/codeql.yml |
| static_analysis_common_vulnerabilities | Met | CodeQL security-extended queries. |
| static_analysis_fixed | Met | No open code scanning alerts (check the Security tab first). |
| static_analysis_often | Met | Every push, every pull request and weekly. |
| dynamic_analysis | Met | Property-based fuzz tests with fast-check (tests/property.test.ts) run in CI. |
| dynamic_analysis_unsafe | N/A | TypeScript is memory safe. |
| dynamic_analysis_enable_assertions | Met | Tests run with assertions; fast-check reports any counterexample. |
| dynamic_analysis_fixed | Met | No open findings. |

## Code review and contributors

Code-Review counts how many recent changes were approved by someone other than their author. Contributors counts people from different organisations who have landed commits. Neither can be faked honestly, and neither should be. Realistic ways to raise them:

1. **Ask one trusted person to review.** A friend or colleague who can read TypeScript or HTML. Add them under Settings, Collaborators with Write access (or Triage if they should only comment), and to `.github/CODEOWNERS`. Each pull request they approve before merging counts. Even approving the small ones helps.
2. **Good first issues.** Issues #24 to #28 were opened from the drafts below on 20 December.
3. **Say it in launch posts.** One line such as "Looking for people to review pull requests or add framework notes" in the Reddit replies and the README brings in first contributors.
4. **Thank people publicly.** A contributors line in the changelog and release notes for every outside change.
5. **Reply to every outside pull request within a few days.** Quick, kind first reviews are what turns one-off contributors into regular ones.

Code-Review rises a little with each reviewed change and reaches 10 when every change in the last 30 commits was reviewed. Contributors gets full marks with people from three or more different organisations (GitHub uses the company field on profiles).

### Draft good first issues

**Add framework notes for Nuxt**
> The fix skill looks up where each framework sets titles, descriptions and canonicals in `skills/shipseo/references/frameworks.md`. Nuxt is missing. Add a short section in the same format as the others: where `<head>` lives (`useHead`, `useSeoMeta`), how pages set a title, and how to set a canonical. No code changes needed. Labels: good first issue, documentation.

**Add framework notes for Gatsby**
> Same as above for Gatsby (the Head API). Labels: good first issue, documentation.

**Plain-English wording review of the guide**
> Read https://nate-dawg-519.github.io/shipseo/guide/ as someone who is not a developer and list any sentence you had to read twice. Suggest a simpler version in a pull request to `site/guide/index.html`. Labels: good first issue, documentation, accessibility.

**Test the checker on your own site and report a false positive**
> Run `npx shipseo@latest check https://your-site` or use the web checker, and if a finding looks wrong, file it with the false positive form. Every report makes the checks better. Labels: good first issue, false positive.

**Keyboard and screen reader pass on the web checker**
> Use https://nate-dawg-519.github.io/shipseo/check/ with only a keyboard and with VoiceOver or NVDA. Report anything you cannot reach or that is read out badly. Labels: help wanted, accessibility.

## SAST

CodeQL runs on every push to `main`, every pull request and weekly (`.github/workflows/codeql.yml`, JavaScript/TypeScript and Actions, security-extended queries). Scorecard scores SAST by how many of the last 30 merged changes had a SAST run. Changes from before CodeQL was added on 19 December count against it, so the score climbs to 10 by itself as new pull requests merge. Nothing to change.

## Maintained

Scorecard gives 0 to any repository created less than 90 days ago, whatever the activity. ShipSEO's repository was created on 25 October 2026, so this check starts counting from 23 January 2027 and should then score highly as long as commits and issue replies keep coming.
