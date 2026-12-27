import { crawl } from "./crawler.js";
import { runChecks } from "./checks/index.js";
import { summarise } from "./report.js";
import { NetworkPolicy } from "./network.js";
import { connectedDeepProviders, runDeep } from "./providers/index.js";
import type { CrawlOptions, CrawlResult } from "./types.js";

export { crawl, swapOrigin, OriginUnreachableError, RobotsOptOutError, AI_PROBE_AGENTS } from "./crawler.js";
export { allChecks, runChecks } from "./checks/index.js";
export { renderReport, summarise, scopeOf } from "./report.js";
export { diff, renderDiff, findingKey, normaliseKey } from "./diff.js";
export { parsePage } from "./page.js";
export { limitHtml, MAX_DEPTH, MAX_ELEMENTS } from "./html-limits.js";
export type { LimitedHtml } from "./html-limits.js";
export { parseRobots, isAllowed, isFullyBlocked } from "./robots.js";
export { NetworkPolicy, HostNotAllowedError, PrivateAddressError, PortNotAllowedError, isInternalAddress, makePublicLookup, nodeFetch, guardedFetch, redact, redactKnownKeys, KEY_ENV_VARS } from "./network.js";
export { DEEP_PROVIDERS, connectedDeepProviders, runDeep, loadDotEnv, FileCache, MemoryCache } from "./providers/index.js";
export { PROVIDERS, renderConnect } from "./connect.js";
export { recordRun, readHistory, snapshotOf, trendBetween, renderTrend, renderTimeline, HISTORY_FILE } from "./history.js";
export type { Snapshot, Trend } from "./history.js";
export { readGscExport, parseCsv, rowsFromCsv, unzip } from "./gsc-file.js";
export { analyseGsc } from "./providers/gsc.js";
export type { GscData } from "./providers/gsc.js";
export type { CruxData } from "./providers/crux.js";
export { loadConfig, init, renderWorkflow, CONFIG_FILE, WORKFLOW_FILE } from "./config.js";
export type { ShipseoConfig, InitOptions, InitResult } from "./config.js";
export { plainFixes, plainGuide, plainGuideIds, renderPlainFixes, supportMessage, headlines, isLater, fixGuidesAsset, PRIORITY, WHO_LABEL } from "./plain.js";
export type { PlainFix, PlainGuide, PlatformSteps, Who } from "./plain.js";
export { PLATFORMS, detectPlatform, detectSeoPlugin, sitePlatform, platformLabel, isPlatform } from "./platform.js";
export type { Platform } from "./platform.js";
export * from "./types.js";

import { VERSION } from "./version.js";
export { VERSION };

export async function audit(opts: CrawlOptions): Promise<CrawlResult> {
  const started = Date.now();
  const env = opts.env ?? process.env;
  const policy = opts.policy ?? new NetworkPolicy();
  const context = await crawl({ ...opts, policy });
  const findings = runChecks(context);
  const result: CrawlResult = {
    shipseo: VERSION,
    context,
    findings,
    summary: summarise(findings, context, Date.now() - started),
  };
  const providers = connectedDeepProviders(env);
  if (providers.length && opts.deep !== false && context.crawl.mode === "discover") {
    const budgetUsd = opts.budgetUsd ?? 1;
    const deep = await runDeep(context, { env, budgetUsd, cache: opts.cache, policy, log: opts.progress ?? opts.log, dryRun: opts.estimateOnly });
    result.findings = runChecks(context).concat(deep.findings).sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.id.localeCompare(b.id) || a.url.localeCompare(b.url));
    result.deep = {
      budgetUsd,
      providers: deep.summaries.map((s) => ({ provider: s.provider, ran: s.ran, requests: s.requestsMade, usdSpent: s.usdSpent, usdEstimated: s.estimate.usd, findings: s.findings, notes: s.notes })),
      data: deep.data,
    };
    result.summary = summarise(result.findings, context, Date.now() - started);
    // Deep providers were allowed onto the network; record the final host list.
    context.crawl.allowedHosts = policy.allowed();
    context.crawl.requestsByHost = Object.fromEntries(policy.counts);
  }
  return result;
}

const ORDER = { critical: 0, high: 1, medium: 2, low: 3 } as const;
export { CAUSES, CAUSE_LABEL, CAUSE_SHORT, CAUSE_WHY, causeOf, causeCounts } from "./causes.js";
export type { Cause } from "./causes.js";
export { impactOf } from "./report.js";
export type { Impact } from "./report.js";
