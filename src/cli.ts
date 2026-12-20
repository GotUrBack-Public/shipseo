#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { audit, OriginUnreachableError, VERSION, connectedDeepProviders, loadDotEnv, FileCache } from "./index.js";
import { diff, renderDiff } from "./diff.js";
import { renderReport } from "./report.js";
import { renderPlainFixes } from "./plain.js";
import { PLATFORMS, isPlatform } from "./platform.js";
import { readHistory, recordRun, renderTimeline, trendBetween, HISTORY_FILE } from "./history.js";
import type { CrawlResult } from "./types.js";
import { NetworkPolicy, redact, redactKnownKeys } from "./network.js";
import { CONFIG_FILE, WORKFLOW_FILE, init, loadConfig, renderWorkflow } from "./config.js";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const HELP = `shipseo ${VERSION}

Four things it can do:
  shipseo check <url>                Check a site and write a report. Changes nothing. (alias: crawl)
  /shipseo <url>                     Fix: in your agent, inside the site's repo. Opens one pull request with proof.
  shipseo watch                      Watch: run it on every deploy from GitHub Actions. Prints the workflow to add.
  shipseo connect                    Deep: connect your own keys for rankings, Core Web Vitals and AI search citations.

Set up a repo once:
  shipseo init <url>                 Write .shipseo.json (defaults for every command here) and the Watch workflow.
                                     --profile news, --fail-on high|critical|none, --no-workflow, --force to overwrite

Behind those:
  shipseo recheck <url> [options]    Re-check every URL from an earlier check (use with --base for a local build)
  shipseo diff <before> <after>      Compare two checks, print a Markdown table for the PR body
  shipseo trend [url]                Every recorded check, oldest first: findings, Core Web Vitals, search clicks
  shipseo checks                     List every check id

Options:
  --out <dir>        Output directory (default: shipseo)
  --max <n>          Maximum pages to discover (default: 500). Ignored by recheck, which fetches every URL in --from
  --concurrency <n>  Parallel requests (default: 8)
  --delay <ms>       Pause between requests, one at a time (for sites that rate-limit)
  --base <url>       Fetch from this origin instead (e.g. http://localhost:3100) but report URLs as the live site
  --from <file>      For recheck: the check to take URLs from (default: <out>/before.json)
  --attempted <file> For diff: JSON array of "id url" keys the agent tried to fix
  --budget <usd>     Deep mode: most that paid providers may spend this run (default 1.00)
  --estimate         Deep mode: show what connected providers would cost, call nothing
  --gsc <path>       Join a Search Console Performance export (.zip, folder or CSV) to the crawl. No API needed
  --no-deep          Skip connected providers, local crawl only
  --profile <name>   Threshold profile: default, or news (headline-length titles allowed)
  --platform <name>  Plain-English steps in fixes.md for: wix, squarespace, wordpress, shopify, webflow, godaddy, other
                     (detected automatically when left out)
  --full             Report lists every row instead of the first 25 per check
  --quiet            Phase lines only, no per-URL output
  --json             Print the result to stdout instead of writing files
  --no-history       Do not add this check to <out>/history.jsonl
  --ignore-robots    Also fetch URLs robots.txt disallows (only on a site you run)
  --allow-private    Let links, redirects and sitemaps reach private or internal addresses (intranet sites).
                     The site you name, and --base, are always allowed even when they are local

Any option, and the url, can be set once in .shipseo.json (see shipseo init). Flags win over the file.

Exit codes: 0 ok, 1 usage or internal error, 2 origin unreachable (no report written)

Privacy: ShipSEO only ever contacts the site you point it at (and, if you use --base, your local build).
It sends nothing to the ShipSEO authors or anyone else, keeps no account, and has no telemetry.
Reports are written to the output directory on this machine and nowhere else.
Every request passes through a host allowlist; anything off-site is refused and counted in the report.
Internal addresses (localhost, 10.x, 192.168.x, cloud metadata) are refused unless you named them yourself.
Pages robots.txt disallows for ShipSEO are skipped unless you pass --ignore-robots.
`;

/** The front door. Asks one question, then hands off to the matching command. */
async function frontDoor(): Promise<string[]> {
  if (!stdin.isTTY) {
    process.stdout.write(HELP);
    return [];
  }
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    process.stdout.write(`shipseo ${VERSION}

What do you want to do?

  1  Check a site and get a report (changes nothing)
  2  Fix a site: open a pull request with proof (runs in your coding agent)
  3  Watch a site on every deploy (GitHub Actions; writes the workflow into this repo)
  4  Connect your own keys for deeper checks

`);
    const choice = (await rl.question("Pick 1 to 4, or press Enter for help: ")).trim();
    if (choice === "1") {
      const url = (await rl.question("Site URL: ")).trim();
      return url ? ["check", url] : [];
    }
    if (choice === "2") {
      process.stdout.write(`
Fix mode runs inside your coding agent, in the site's repository:

  Claude Code, Cursor or Codex:  /shipseo https://your-site.com
  Not installed yet:             npx skills add nate-dawg-519/shipseo

It checks the site, fixes what is safe in the repo, rebuilds, re-checks, and opens one pull request.
`);
      return [];
    }
    if (choice === "3") {
      const url = (await rl.question("Site URL (Enter to just print the workflow): ")).trim();
      return url ? ["init", url] : ["watch"];
    }
    if (choice === "4") return ["connect"];
    process.stdout.write(HELP);
    return [];
  } finally {
    rl.close();
  }
}

function parseArgs(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else flags[key] = true;
    } else positional.push(a);
  }
  return { positional, flags };
}

/** A whole number from a flag or .shipseo.json, or undefined when unset. Anything else is a usage error, not a silent 0-page run. */
function wholeNumber(name: string, raw: string | boolean | number | undefined, min: number): number | undefined {
  if (raw === undefined || raw === false) return undefined;
  const n = typeof raw === "number" ? raw : typeof raw === "string" && /^\s*\d+\s*$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(n) || n < min) throw new Error(`--${name} must be a whole number of at least ${min} (got ${raw === true ? "nothing" : String(raw)})`);
  return n;
}

/** A dollar amount: a non-negative number. */
function amount(name: string, raw: string | boolean | number | undefined): number | undefined {
  if (raw === undefined || raw === false) return undefined;
  const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  if (!Number.isFinite(n) || n < 0) throw new Error(`--${name} must be a number of 0 or more (got ${raw === true ? "nothing" : String(raw)})`);
  return n;
}

function readResult(path: string): CrawlResult {
  return JSON.parse(readFileSync(path, "utf8")) as CrawlResult;
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [cmd, ...rest] = positional;
  const scrub = (m: string) => redactKnownKeys(redact(m));
  const err = (m: string) => process.stderr.write(scrub(m) + "\n");
  const progress = flags.json ? () => {} : err;
  const log = flags.quiet || flags.json ? () => {} : err;
  const config = loadConfig(process.cwd());
  const outDir = typeof flags.out === "string" ? flags.out : (config.out ?? "shipseo");

  if (flags.version || cmd === "version") {
    process.stdout.write(`shipseo ${VERSION}\n`);
    return;
  }
  if (cmd === "help" || flags.help) {
    process.stdout.write(HELP);
    return;
  }
  if (!cmd) {
    const next = await frontDoor();
    if (!next.length) return;
    process.argv = [process.argv[0], process.argv[1], ...next];
    return main();
  }

  if (cmd === "watch") {
    process.stdout.write(`Add this workflow to the site's repository. It checks the site on every pull request and push,
comments the before/after table on the PR, and fails the job when a new finding at or above fail-on appears.
It runs on your own GitHub Actions minutes; nothing is sent anywhere else.

# ${WORKFLOW_FILE}
${renderWorkflow(config)}
Or run \`shipseo init <url>\` in the repo to write this file and ${CONFIG_FILE} in one go.
The action keeps its baseline in shipseo/before.json in the repo, so the first run only reports and later runs diff against it.
`);
    return;
  }

  if (cmd === "init") {
    const failOn = flags["fail-on"];
    if (failOn !== undefined && failOn !== "critical" && failOn !== "high" && failOn !== "none") throw new Error("--fail-on must be critical, high or none");
    const r = init({
      dir: process.cwd(),
      url: rest[0],
      profile: flags.profile === "news" ? "news" : flags.profile === "default" ? "default" : undefined,
      failOn: failOn as "critical" | "high" | "none" | undefined,
      max: wholeNumber("max", flags.max, 1),
      workflow: !flags["no-workflow"],
      force: Boolean(flags.force),
    });
    for (const f of r.written) process.stdout.write(`wrote ${f}\n`);
    for (const f of r.skipped) process.stdout.write(`kept ${f} (exists; --force to overwrite)\n`);
    if (!r.config.url) process.stdout.write(`no url yet: shipseo init <url>, or edit ${CONFIG_FILE}\n`);
    else process.stdout.write(`\nNext: shipseo check (uses ${r.config.url})${r.written.includes(WORKFLOW_FILE) ? `, then commit ${WORKFLOW_FILE} to turn on Watch` : ""}\n`);
    return;
  }

  if (cmd === "connect") {
    const { renderConnect } = await import("./connect.js");
    process.stdout.write(renderConnect());
    return;
  }

  if (cmd === "checks") {
    const { allChecks } = await import("./checks/index.js");
    for (const c of allChecks) process.stdout.write(`${c.id}\n`);
    return;
  }

  if (cmd === "check" || cmd === "crawl" || cmd === "recheck") {
    const url = rest[0] ?? config.url;
    if (!url) throw new Error(`Usage: shipseo ${cmd} <url>  (or set "url" in ${CONFIG_FILE} with shipseo init)`);
    const profileFlag = typeof flags.profile === "string" ? flags.profile : config.profile;
    const platformFlag = flags.platform;
    if (platformFlag !== undefined && !isPlatform(platformFlag)) throw new Error(`--platform must be one of: ${PLATFORMS.map((p) => p.id).join(", ")}`);
    const platform = isPlatform(platformFlag) ? platformFlag : undefined;
    const opts = {
      url: url.startsWith("http") ? url : `https://${url}`,
      max: wholeNumber("max", flags.max ?? config.max, 1),
      concurrency: wholeNumber("concurrency", flags.concurrency ?? config.concurrency, 1),
      base: typeof flags.base === "string" ? flags.base : undefined,
      delayMs: wholeNumber("delay", flags.delay ?? config.delay, 0),
      ignoreRobots: Boolean(flags["ignore-robots"] ?? config.ignoreRobots),
      policy: flags["allow-private"] || config.allowPrivate ? new NetworkPolicy([], { allowPrivate: true }) : undefined,
      urls: undefined as string[] | undefined,
      log,
      progress,
      deep: flags["no-deep"] ? false : undefined,
      budgetUsd: amount("budget", flags.budget ?? config.budget),
      estimateOnly: Boolean(flags.estimate),
      profile: profileFlag === "news" ? ("news" as const) : ("default" as const),
      cache: new FileCache(outDir),
    };
    loadDotEnv(process.cwd());
    const gscFile = typeof flags.gsc === "string" ? flags.gsc : config.gsc;
    if (gscFile) process.env.SHIPSEO_GSC_FILE = gscFile;
    const connected = connectedDeepProviders();
    if (connected.length && opts.deep !== false) progress(`deep mode: ${connected.map((p) => p.name).join(", ")} connected, budget $${(opts.budgetUsd ?? 1).toFixed(2)}`);
    let outName = "before";
    if (cmd === "recheck") {
      const from = typeof flags.from === "string" ? flags.from : join(outDir, "before.json");
      const prev = readResult(from);
      opts.urls = [...new Set(prev.context.pages.flatMap((p) => [p.requestedUrl, p.url]))];
      outName = "after";
      progress(`re-checking all ${opts.urls.length} urls from ${from}`);
    }
    const result = await audit(opts);
    const json = scrub(JSON.stringify(result, null, 2));
    if (flags.json) {
      process.stdout.write(json + "\n");
      return;
    }
    mkdirSync(outDir, { recursive: true });
    const jsonPath = join(outDir, `${outName}.json`);
    writeFileSync(jsonPath, json);
    const mdPath = join(outDir, `${outName === "before" ? "report" : "report-after"}.md`);
    // Only full checks go in the history: a recheck of a local build is not a point on the site's timeline.
    let trend = null;
    if (cmd !== "recheck" && !flags["no-history"] && !opts.base) {
      const { previous, current } = recordRun(outDir, JSON.parse(json) as CrawlResult);
      if (previous) trend = trendBetween(previous, current);
    }
    writeFileSync(mdPath, scrub(renderReport(result, { full: Boolean(flags.full), trend })));
    // fixes.md: the same findings as a plain-English to-do list for whoever edits the site in a browser.
    const fixesPath = join(outDir, outName === "before" ? "fixes.md" : "fixes-after.md");
    writeFileSync(fixesPath, scrub(renderPlainFixes(result, { platform })));
    const s = result.summary;
    progress("");
    progress(`${s.pages} pages, ${s.findings} findings (critical ${s.bySeverity.critical}, high ${s.bySeverity.high}, medium ${s.bySeverity.medium}, low ${s.bySeverity.low}), ${s.safeFixes} safe fixes`);
    if (s.partial) progress(`partial: ${s.partial}`);
    if (result.deep) {
      for (const d of result.deep.providers) {
        progress(
          d.ran
            ? `deep: ${d.provider} made ${d.requests} requests, spent $${d.usdSpent.toFixed(3)}, ${d.findings} findings${d.notes.length ? `; ${d.notes.join("; ")}` : ""}`
            : `deep: ${d.provider} estimate ${d.usdEstimated ? `$${d.usdEstimated.toFixed(3)}` : "free"}${d.notes.length ? `; ${d.notes.join("; ")}` : ""}`,
        );
      }
    }
    if (trend) progress(`since last run (${trend.days}d): ${trend.findings.from} -> ${trend.findings.to} findings, ${trend.newKeys.length} new, ${trend.goneKeys.length} gone`);
    progress(`wrote ${jsonPath}, ${mdPath} and ${fixesPath} (plain-English steps, no coding needed)`);
    return;
  }

  if (cmd === "trend") {
    const runs = readHistory(outDir);
    const url = rest[0] ?? config.url;
    const origin = url ? new URL(url.startsWith("http") ? url : `https://${url}`).origin : undefined;
    if (flags.json) process.stdout.write(JSON.stringify(origin ? runs.filter((r) => r.origin === origin) : runs, null, 2) + "\n");
    else process.stdout.write(`${join(outDir, HISTORY_FILE)}\n\n${renderTimeline(runs, origin)}`);
    return;
  }

  if (cmd === "diff") {
    const [b, a] = rest;
    if (!b || !a) throw new Error("Usage: shipseo diff <before.json> <after.json>");
    const before = readResult(b);
    const after = readResult(a);
    const attempted = typeof flags.attempted === "string" ? (JSON.parse(readFileSync(flags.attempted, "utf8")) as string[]) : [];
    const d = diff(before, after, attempted);
    if (flags.json) process.stdout.write(JSON.stringify(d, null, 2) + "\n");
    else process.stdout.write(renderDiff(before, after, d) + "\n");
    return;
  }

  throw new Error(`Unknown command: ${cmd}\n\n${HELP}`);
}

main().catch((e) => {
  const msg = redactKnownKeys(redact((e as Error).message));
  if (e instanceof OriginUnreachableError) {
    process.stderr.write(`shipseo: ${msg}\n`);
    process.exit(2);
  }
  process.stderr.write(`shipseo: ${msg}\n`);
  process.exit(1);
});
