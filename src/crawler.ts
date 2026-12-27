import { decidingRule, isAllowed as robotsAllow, parseRobots } from "./robots.js";
import { guardedFetch, HostNotAllowedError, NetworkPolicy, PrivateAddressError } from "./network.js";
import { looksLikeAsset, normaliseUrl, parsePage, sameSite } from "./page.js";
import type { CrawlOptions, CrawlMeta, OriginVariant, PageData, RobotsTxt, SiteContext, SitemapInfo } from "./types.js";

import { VERSION } from "./version.js";

const DEFAULT_UA = `Mozilla/5.0 (compatible; ShipSEO/${VERSION}; +https://github.com/nate-dawg-519/shipseo)`;

/** User agents probed against the home page to detect edge-level AI bot blocking. */
export const AI_PROBE_AGENTS: Record<string, string> = {
  GPTBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
  ClaudeBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
  PerplexityBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
  "OAI-SearchBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.3; +https://openai.com/searchbot",
  "Claude-SearchBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +Searchbot@anthropic.com)",
};

/** The site's robots.txt disallows ShipSEO from the start URL, and the caller asked for that to stop the check. */
export class RobotsOptOutError extends Error {
  constructor(
    public readonly url: string,
    public readonly rule: string,
  ) {
    super(`${url} asks ShipSEO not to crawl it (robots.txt: Disallow: ${rule}). No pages were fetched.`);
    this.name = "RobotsOptOutError";
  }
}

export class OriginUnreachableError extends Error {
  constructor(
    public readonly url: string,
    public readonly detail: string,
  ) {
    super(`${url} is unreachable (${detail}). No report written.`);
    this.name = "OriginUnreachableError";
  }
}

interface FetchResult {
  finalUrl: string;
  status: number;
  chain: string[];
  headers: Headers | null;
  body: string;
  ms: number;
  error?: string;
}

const MAX_BODY_BYTES = 5 * 1024 * 1024;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Read at most MAX_BODY_BYTES of a response as text. Pages larger than that are truncated, which is itself a finding-worthy fact. */
async function readCapped(res: Response): Promise<{ text: string; truncated: boolean }> {
  if (!res.body) return { text: await res.text(), truncated: false };
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let truncated = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      chunks.push(value.subarray(0, value.byteLength - (total - MAX_BODY_BYTES)));
      truncated = true;
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
  }
  return { text: new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks)), truncated };
}

function retryAfterMs(res: Response): number {
  const h = res.headers.get("retry-after");
  if (!h) return 2000;
  const secs = Number(h);
  if (!Number.isNaN(secs)) return Math.min(secs * 1000, 30000);
  const at = Date.parse(h);
  return Number.isNaN(at) ? 2000 : Math.min(Math.max(at - Date.now(), 0), 30000);
}

type FetchImpl = typeof fetch;

/** Contact, visit and opening-times pages: crawled early so local business checks see them. */
const CONTACT_PATH = /\/(?:pages\/)?(?:contact(?:-us)?|get-in-touch|find-us|visit(?:-us)?|locations?|opening-(?:times|hours))\/?$/i;

/**
 * One line saying why a request failed. Codes are not always strings: some sockets fail with the number 0.
 * Take the first non-empty text, so one odd link is reported as dead instead of crashing the whole run.
 */
export function fetchErrorText(e: unknown, timeoutMs: number): string {
  const err = (e ?? {}) as { name?: unknown; message?: unknown; cause?: { code?: unknown; message?: unknown; errors?: { code?: unknown }[] } };
  if (err.name === "AbortError") return `timeout after ${timeoutMs}ms`;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v : typeof v === "number" && v !== 0 ? String(v) : undefined);
  const cause = err.cause && typeof err.cause === "object" ? err.cause : undefined;
  const inner = Array.isArray(cause?.errors) ? cause.errors.map((x) => text(x?.code)).find(Boolean) : undefined;
  return text(cause?.code) ?? inner ?? text(cause?.message) ?? text(err.message) ?? "fetch failed";
}

async function fetchFollowing(f: FetchImpl, url: string, ua: string, timeoutMs: number, wantBody = true): Promise<FetchResult> {
  const chain: string[] = [];
  let current = url;
  const started = Date.now();
  let retried = false;
  let lastRedirect = 0;
  for (let hop = 0; hop < 10; hop++) {
    const ac = new AbortController();
    // The deadline covers headers AND body. A server that sends headers then stalls must not hold a worker.
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const res = await f(current, {
        redirect: "manual",
        signal: ac.signal,
        headers: { "user-agent": ua, accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" },
      });
      // One retry on rate limiting or a transient server error, honouring Retry-After.
      if ((res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) && !retried) {
        clearTimeout(timer);
        retried = true;
        const wait = retryAfterMs(res);
        await res.body?.cancel().catch(() => {});
        await sleep(wait);
        hop--;
        continue;
      }
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        clearTimeout(timer);
        const next = normaliseUrl(res.headers.get("location")!, current);
        if (!next) return { finalUrl: current, status: res.status, chain, headers: res.headers, body: "", ms: Date.now() - started };
        chain.push(current);
        lastRedirect = res.status;
        current = next;
        await res.body?.cancel().catch(() => {});
        continue;
      }
      if (!wantBody) {
        clearTimeout(timer);
        await res.body?.cancel().catch(() => {});
        return { finalUrl: current, status: res.status, chain, headers: res.headers, body: "", ms: Date.now() - started };
      }
      const { text, truncated } = await readCapped(res);
      clearTimeout(timer);
      return {
        finalUrl: current,
        status: res.status,
        chain,
        headers: res.headers,
        body: text,
        ms: Date.now() - started,
        ...(truncated ? { error: `body truncated at ${MAX_BODY_BYTES} bytes` } : {}),
      };
    } catch (e) {
      clearTimeout(timer);
      if (e instanceof PrivateAddressError) {
        return { finalUrl: current, status: 0, chain, headers: null, body: "", ms: Date.now() - started, error: `refused: ${new URL(current).hostname} resolves to an internal address (${e.address})` };
      }
      if (e instanceof HostNotAllowedError) {
        // A redirect that leaves the site (/chat -> discord.gg, /login -> github.com, a PDF on a CDN) is the
        // site's choice, not a dead link. Report the redirect itself and stop there; we never contact the other host.
        if (chain.length && lastRedirect) {
          return { finalUrl: current, status: lastRedirect, chain, headers: null, body: "", ms: Date.now() - started, error: `redirects off-site to ${new URL(current).host}` };
        }
        return { finalUrl: current, status: 0, chain, headers: null, body: "", ms: Date.now() - started, error: "refused: host not allowed" };
      }
      const err = e as Error & { cause?: { code?: string } };
      if (!retried && err.name !== "AbortError") {
        // Connection reset, DNS blip, TLS hiccup: one retry after a short pause.
        retried = true;
        await sleep(1000);
        hop--;
        continue;
      }
      const msg = fetchErrorText(err, timeoutMs);
      return { finalUrl: current, status: 0, chain, headers: null, body: "", ms: Date.now() - started, error: msg };
    }
  }
  return { finalUrl: current, status: 0, chain, headers: null, body: "", ms: Date.now() - started, error: "too many redirects" };
}

const bareHost = (h: string) => h.replace(/^www\./, "").toLowerCase();

/**
 * Rewrite a URL from one origin to another. Compares hostnames (www-insensitive, port-insensitive)
 * and sets protocol, hostname and port separately: the URL `host` setter keeps the old port when
 * the new value has none, which is how a local build on :8477 once mapped back to the live site on :8477.
 */
export function swapOrigin(url: string, from: string, to: string): string {
  if (from === to) return url;
  try {
    const u = new URL(url);
    const f = new URL(from);
    if (bareHost(u.hostname) !== bareHost(f.hostname)) return url;
    const t = new URL(to);
    u.protocol = t.protocol;
    u.hostname = t.hostname;
    u.port = t.port;
    return u.toString();
  } catch {
    return url;
  }
}

function extractLocs(xml: string): string[] {
  const out: string[] = [];
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) out.push(m[1].replace(/&amp;/g, "&"));
  return out;
}

/**
 * W3C Datetime, the only format the sitemap protocol allows: YYYY, YYYY-MM, YYYY-MM-DD, or a date with a time,
 * in which case the time zone (Z or +hh:mm) is required. "2026-12-01 10:00" and "2026-12-01T10:00:00" (no zone) are not valid.
 */
export const W3C_DATETIME = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d))?)?)?$/;

/** Curly quotes a word processor or CMS put in place of straight ones. */
const CURLY = /[\u201C\u201D\u2018\u2019]/;

/** Looks for problems the sitemap still parses through: lastmod values in the wrong format and curly quotes. */
function inspectSitemapXml(xml: string, file: string, acc: NonNullable<SitemapInfo["quality"]>): void {
  const lm = /<lastmod>\s*([^<]*?)\s*<\/lastmod>/gi;
  let m: RegExpExecArray | null;
  while ((m = lm.exec(xml))) {
    if (W3C_DATETIME.test(m[1])) continue;
    acc.lastmodInvalid++;
    if (acc.lastmodExamples.length < 5 && !acc.lastmodExamples.includes(m[1])) acc.lastmodExamples.push(m[1]);
  }
  // Curly quotes inside a tag (xmlns=“...”, version=‘...’) make the XML invalid; inside <loc> they make a broken URL.
  const tag = /<[^>]*>/g;
  while ((m = tag.exec(xml))) {
    if (!CURLY.test(m[0])) continue;
    acc.curlyInMarkup++;
    if (acc.curlyExamples.length < 3) acc.curlyExamples.push(m[0].slice(0, 120));
    if (!acc.curlyFiles.includes(file)) acc.curlyFiles.push(file);
  }
  const loc = /<loc>([^<]*)<\/loc>/gi;
  while ((m = loc.exec(xml))) {
    if (!CURLY.test(m[1])) continue;
    acc.curlyInLoc++;
    if (acc.curlyExamples.length < 3) acc.curlyExamples.push(m[1].trim().slice(0, 120));
    if (!acc.curlyFiles.includes(file)) acc.curlyFiles.push(file);
  }
}

function countTag(xml: string, tag: string): number {
  return (xml.match(new RegExp(`<${tag}[\\s>]`, "gi")) ?? []).length;
}

async function loadSitemap(
  f: FetchImpl,
  robots: RobotsTxt,
  origin: string,
  fetchOrigin: string,
  ua: string,
  timeoutMs: number,
  log: (m: string) => void,
  policy?: NetworkPolicy,
  prefixes: string[] = [],
): Promise<SitemapInfo> {
  // A sitemap is allowed to live on another host (robots.txt "Sitemap:" line, or a redirect to a CDN); Google follows both.
  // We follow it too, for the sitemap only, and the host shows up in "Hosts contacted".
  // The other host is allowed for sitemap files only (policy.scopedTo), never for pages, and the usual
  // private-address guard still applies to it, so a robots.txt line cannot point the crawler at an internal service.
  const fetchSitemap = async (url: string): Promise<FetchResult> => {
    let res = await fetchFollowing(f, swapOrigin(url, origin, fetchOrigin), ua, timeoutMs);
    if (policy && res.error && (res.error.startsWith("redirects off-site") || res.error === "refused: host not allowed")) {
      const host = new URL(res.finalUrl).hostname;
      log(`sitemap is served from ${host}; fetching it from there`);
      res = await fetchFollowing(guardedFetch(policy.scopedTo(res.finalUrl)), res.finalUrl, ua, timeoutMs);
    }
    return res;
  };
  // Root first, then the folders the site lives under (a GitHub Pages project site serves /repo/sitemap.xml).
  const candidates = [
    ...robots.sitemaps,
    ...["/", ...prefixes].flatMap((dir) => [new URL(`${dir}sitemap.xml`, origin).toString(), new URL(`${dir}sitemap_index.xml`, origin).toString()]),
  ];
  const tried: string[] = [];
  const statuses: Record<string, number> = {};
  const seen = new Set<string>();
  const empty = (over: Partial<SitemapInfo>): SitemapInfo => ({
    found: false,
    urlsTried: tried,
    statuses,
    source: null,
    valid: false,
    urls: [],
    urlCount: 0,
    lastmodCount: 0,
    ...over,
  });
  for (const cand of candidates) {
    if (seen.has(cand)) continue;
    seen.add(cand);
    tried.push(cand);
    const res = await fetchSitemap(cand);
    statuses[cand] = res.status;
    if (res.status !== 200) continue;
    const body = res.body.trim();
    if (!body.startsWith("<")) return empty({ found: true, source: cand, error: "Not XML" });
    if (!/<(urlset|sitemapindex)[\s>]/i.test(body)) return empty({ found: true, source: cand, error: "No <urlset> or <sitemapindex> root" });
    const urls = new Set<string>();
    let lastmod = 0;
    const quality: NonNullable<SitemapInfo["quality"]> = { lastmodInvalid: 0, lastmodExamples: [], curlyInMarkup: 0, curlyInLoc: 0, curlyExamples: [], curlyFiles: [] };
    inspectSitemapXml(body, cand, quality);
    if (/<sitemapindex/i.test(body)) {
      const children = extractLocs(body).slice(0, 20);
      log(`sitemap index with ${children.length} child sitemaps`);
      for (const child of children) {
        const c = await fetchSitemap(child);
        statuses[child] = c.status;
        if (c.status === 200) {
          for (const u of extractLocs(c.body)) urls.add(swapOrigin(u, fetchOrigin, origin));
          lastmod += countTag(c.body, "lastmod");
          inspectSitemapXml(c.body, child, quality);
        }
      }
    } else {
      for (const u of extractLocs(body)) urls.add(swapOrigin(u, fetchOrigin, origin));
      lastmod = countTag(body, "lastmod");
    }
    return empty({ found: true, source: cand, valid: true, urls: [...urls], urlCount: urls.size, lastmodCount: lastmod, quality });
  }
  return empty({});
}

function sampleEvenly<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return arr;
  const out: T[] = [];
  const step = arr.length / n;
  for (let i = 0; i < n; i++) out.push(arr[Math.floor(i * step)]);
  return out;
}

async function pool<T>(items: T[], concurrency: number, fn: (item: T) => Promise<void | "stop">, delayMs = 0): Promise<void> {
  let i = 0;
  let stopped = false;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (i < items.length && !stopped) {
      const item = items[i++];
      if ((await fn(item)) === "stop") stopped = true;
      if (delayMs) await sleep(delayMs);
    }
  });
  await Promise.all(workers);
}

/**
 * The folders above the start URL, shallowest first, root excluded: /shipseo/guide/ gives ["/shipseo/", "/shipseo/guide/"].
 * A site hosted in a subfolder (GitHub Pages project sites, /blog/ installs) keeps its sitemap and llms.txt there.
 */
export function sitePrefixes(start: URL, limit = 3): string[] {
  const segs = start.pathname.split("/").slice(1, -1).filter(Boolean);
  const out: string[] = [];
  for (let i = 1; i <= Math.min(segs.length, limit); i++) out.push(`/${segs.slice(0, i).join("/")}/`);
  return out;
}

/** The other spellings of the origin that should all land on it in one hop. */
function originVariants(origin: string): string[] {
  const u = new URL(origin);
  if (u.port || /^(\d+\.){3}\d+$|^localhost$/.test(u.hostname)) return [];
  const bare = bareHost(u.hostname);
  const isWww = u.hostname.startsWith("www.");
  // Only apex domains (example.com, example.co.uk) have a meaningful www twin. docs.example.com does not.
  const labels = bare.split(".");
  const twoPartSuffix = /\.(co|org|ac|gov|ltd|plc|me|net|sch|nhs|police|com)\.(uk|au|nz|za|in|jp|br)$/.test(bare);
  const isApex = labels.length === 2 || (labels.length === 3 && twoPartSuffix);
  if (!isApex) return [`http://${u.hostname}/`];
  const other = isWww ? bare : `www.${bare}`;
  return [`http://${u.hostname}/`, `http://${other}/`, `https://${other}/`].filter((v) => v !== origin + "/");
}

export async function crawl(opts: CrawlOptions): Promise<SiteContext> {
  const log = opts.log ?? (() => {});
  const progress = opts.progress ?? log;
  const ua = opts.userAgent ?? DEFAULT_UA;
  const timeoutMs = opts.timeoutMs ?? 15000;
  // In recheck mode every supplied URL is fetched; --max only governs discovery.
  const max = opts.urls ? Math.max(opts.urls.length, 1) : (opts.max ?? 500);
  const concurrency = opts.delayMs ? 1 : (opts.concurrency ?? 8);
  const delayMs = opts.delayMs ?? 0;
  const deadline = opts.timeLimitMs ? Date.now() + opts.timeLimitMs : Infinity;
  let timeLimitHit: string | undefined;
  const outOfTime = () => {
    if (Date.now() < deadline) return false;
    timeLimitHit ??= `stopped at the ${Math.round((opts.timeLimitMs ?? 0) / 1000)}s time limit`;
    return true;
  };

  const start = new URL(opts.url);
  const origin = start.origin;
  const fetchOrigin = opts.base ? new URL(opts.base).origin : origin;
  const toFetch = (u: string) => swapOrigin(u, origin, fetchOrigin);
  const toIdentity = (u: string) => swapOrigin(u, fetchOrigin, origin);
  const discoveryMode = !opts.urls;

  // The network boundary: the target site, the local build if any, and nothing else.
  const policy = opts.policy ?? new NetworkPolicy();
  policy.trust(origin);
  policy.trust(fetchOrigin);
  const f = guardedFetch(policy);

  progress(`crawling ${origin}${fetchOrigin !== origin ? ` via ${fetchOrigin}` : ""}`);

  // robots.txt first, so a site that opted out is never sent a page request.
  const robotsRes = await fetchFollowing(f, toFetch(new URL("/robots.txt", origin).toString()), ua, timeoutMs);
  const robots = parseRobots(robotsRes.status === 200 ? robotsRes.body : "", robotsRes.status);
  if (opts.honourRobotsOptOut && !robotsAllow(robots, start.toString(), "shipseo")) {
    throw new RobotsOptOutError(start.toString(), decidingRule(robots, start.toString(), "shipseo")?.rule ?? "/");
  }

  // Reachability next. A dead origin must fail loudly, not produce a clean-looking report.
  const probe = await fetchFollowing(f, toFetch(start.toString()), ua, timeoutMs, false);
  if (probe.status === 0) {
    throw new OriginUnreachableError(
      toFetch(start.toString()),
      `${probe.error ?? "no response"}. If this runs inside a sandbox, Node's fetch may not see the proxy; see the skill's Run section`,
    );
  }

  // llms.txt at the root first, then under the folder the site lives in.
  const prefixes = sitePrefixes(start);
  let llmsUrl = new URL("/llms.txt", origin).toString();
  let llmsRes = await fetchFollowing(f, toFetch(llmsUrl), ua, timeoutMs);
  const llmsOk = (r: FetchResult) => r.status === 200 && !/^\s*</.test(r.body);
  for (const dir of prefixes) {
    if (llmsOk(llmsRes)) break;
    const u = new URL(`${dir}llms.txt`, origin).toString();
    const r = await fetchFollowing(f, toFetch(u), ua, timeoutMs);
    if (llmsOk(r)) {
      llmsUrl = u;
      llmsRes = r;
    }
  }
  const llmsBody = llmsRes.status === 200 ? llmsRes.body : "";
  const llmsTxt = {
    found: llmsOk(llmsRes),
    status: llmsRes.status,
    url: llmsUrl,
    startsWithH1: /^\s*#\s+\S/.test(llmsBody),
    linkCount: (llmsBody.match(/\]\(https?:\/\//g) ?? []).length,
    bytes: llmsBody.length,
  };

  const sitemap = await loadSitemap(f, robots, origin, fetchOrigin, ua, timeoutMs, log, policy, prefixes);
  progress(sitemap.found ? `sitemap: ${sitemap.urlCount} urls from ${sitemap.source}` : "sitemap: not found");

  const sitemapSet = new Set(sitemap.urls.map((u) => u.replace(/\/$/, "")));
  const inSitemap = (u: string) => sitemapSet.has(u.replace(/\/$/, ""));

  // Discovery honours robots.txt for ShipSEO's own token (falling back to the * group). The start URL is always
  // fetched because the user asked for it. --ignore-robots lifts this for owners checking their own site.
  const robotsSkippedSet = new Set<string>();
  const mayFetch = (u: string) => {
    if (opts.ignoreRobots || !discoveryMode || robotsAllow(robots, u, "shipseo")) return true;
    robotsSkippedSet.add(u.replace(/\/$/, ""));
    return false;
  };

  const queue: string[] = [];
  const queued = new Set<string>();
  const enqueue = (u: string) => {
    const key = u.replace(/\/$/, "");
    if (queued.has(key)) return false;
    if (u !== start.toString() && !mayFetch(u)) return false;
    queued.add(key);
    queue.push(u);
    return true;
  };

  let sitemapSampled = 0;
  if (opts.urls) {
    for (const u of opts.urls) enqueue(toIdentity(u));
  } else {
    enqueue(start.toString());
    // Leave two places for the contact or visit page found from the home page; links fill them otherwise.
    const sample = sampleEvenly(sitemap.urls, max > 8 ? max - 3 : max);
    sitemapSampled = sample.length;
    for (const u of sample) if (sameSite(u, origin)) enqueue(u);
  }

  const pages: PageData[] = [];
  const linkStatus: Record<string, number> = {};
  const linkFinal: Record<string, string> = {};
  let offsiteRedirects = 0;
  const seenPages = new Set<string>();

  const fetchPage = async (url: string) => {
    const res = await fetchFollowing(f, toFetch(url), ua, timeoutMs);
    const finalUrl = toIdentity(res.finalUrl);
    const contentType = res.headers?.get("content-type") ?? "";
    const base: PageData = {
      url: finalUrl,
      requestedUrl: url,
      status: res.status,
      redirectChain: res.chain.map(toIdentity),
      contentType,
      fetchMs: res.ms,
      title: null,
      description: null,
      h1s: [],
      canonical: null,
      canonicalRaw: null,
      robotsMeta: null,
      xRobotsTag: res.headers?.get("x-robots-tag") ?? null,
      lang: null,
      viewport: null,
      og: { title: null, description: null, image: null },
      jsonLd: [],
      internalLinks: [],
      externalLinkCount: 0,
      imagesTotal: 0,
      imagesMissingAlt: [],
      imagesMissingDimensions: [],
      hreflang: [],
      wordCount: 0,
      generator: null,
      framework: null,
      htmlBytes: res.body.length,
      inSitemap: inSitemap(url) || inSitemap(finalUrl),
      error: res.error,
    };
    linkStatus[url] = res.status;
    linkStatus[finalUrl] = res.status;
    if (res.chain.length) linkFinal[url] = finalUrl;
    if (res.error?.startsWith("redirects off-site")) offsiteRedirects++;
    if (res.status === 200 && /html/i.test(contentType)) {
      const parsed = parsePage(res.body, finalUrl);
      parsed.internalLinks = parsed.internalLinks.map(toIdentity);
      if (parsed.canonical) parsed.canonical = toIdentity(normaliseUrl(parsed.canonical, finalUrl) ?? parsed.canonical);
      if (parsed.og.image) parsed.og.image = toIdentity(normaliseUrl(parsed.og.image, finalUrl) ?? parsed.og.image);
      Object.assign(base, parsed);
    }
    return base;
  };

  // Breadth-first: process the queue in waves so discovery can add to it.
  while (queue.length && pages.length < max && !outOfTime()) {
    const wave = queue.splice(0, Math.min(queue.length, max - pages.length));
    await pool(
      wave,
      concurrency,
      async (url) => {
        if (outOfTime()) return "stop";
        const page = await fetchPage(url);
        const key = page.url.replace(/\/$/, "");
        if (seenPages.has(key) && page.redirectChain.length) {
          // A redirect landed on a page we already have. Keep the redirect record for the chain check.
          pages.push({ ...page, internalLinks: [] });
          return;
        }
        seenPages.add(key);
        pages.push(page);
        log(`${page.status} ${page.url} (${page.fetchMs}ms)`);
        if (discoveryMode) {
          // The contact or visit page holds what a local customer needs (phone, hours, map), and checks that say
          // "no page shows X" are only fair if it was read. Put up to two of them first, even when the sitemap
          // sample has already filled the page budget.
          let priority = 0;
          for (const l of page.internalLinks) {
            if (priority >= 2 || !CONTACT_PATH.test(new URL(l).pathname) || queued.has(l.replace(/\/$/, "")) || seenPages.has(l.replace(/\/$/, ""))) continue;
            if (enqueue(l)) {
              queue.unshift(queue.pop()!);
              if (pages.length + queue.length > max) queue.pop();
              priority++;
            }
          }
          for (const l of page.internalLinks) {
            if (!looksLikeAsset(l) && pages.length + queue.length < max) enqueue(l);
          }
        }
      },
      delayMs,
    );
  }
  const hitMax = discoveryMode && pages.length >= max && (queue.length > 0 || sitemap.urlCount > sitemapSampled);
  progress(`${pages.length} pages fetched${hitMax ? ` (hit --max ${max}, ${queue.length} queued urls not crawled)` : ""}${robotsSkippedSet.size ? `, ${robotsSkippedSet.size} skipped by robots.txt` : ""}`);

  // Status-check every internal link target and og:image we have not already fetched.
  const targets = new Set<string>();
  for (const p of pages) {
    for (const l of p.internalLinks) if (!(l in linkStatus) && mayFetch(l)) targets.add(l);
    if (p.og.image && sameSite(p.og.image, origin) && !(p.og.image in linkStatus)) targets.add(p.og.image);
    for (const h of p.hreflang) if (sameSite(h.href, origin) && !(h.href in linkStatus)) targets.add(h.href);
  }
  const targetList = outOfTime() ? [] : [...targets].slice(0, opts.maxLinkChecks ?? 1000);
  let linkCheckAborted: string | undefined;
  if (targetList.length) progress(`checking ${targetList.length} linked urls`);
  let consecutiveDead = 0;
  let checked = 0;
  await pool(
    targetList,
    concurrency,
    async (url) => {
      if (outOfTime()) return "stop";
      const res = await fetchFollowing(f, toFetch(url), ua, timeoutMs, false);
      linkStatus[url] = res.status;
      if (res.chain.length) linkFinal[url] = toIdentity(res.finalUrl);
      if (res.error?.startsWith("redirects off-site")) offsiteRedirects++;
      checked++;
      if (checked % 100 === 0) progress(`  ${checked}/${targetList.length} linked urls checked`);
      // Circuit breaker: if the target host stops answering, do not spend hours on timeouts.
      if (res.status === 0 && /timeout|ECONNREFUSED|ENOTFOUND|EHOSTUNREACH/.test(res.error ?? "")) {
        if (++consecutiveDead >= 20) {
          linkCheckAborted = `stopped after ${consecutiveDead} consecutive unreachable targets (${res.error}); ${targetList.length - checked} links not checked`;
          progress(linkCheckAborted);
          return "stop";
        }
      } else consecutiveDead = 0;
    },
    delayMs,
  );

  // Probes that only make sense against the live site, not a local build.
  const uaProbe: Record<string, number> = {};
  const variants: OriginVariant[] = [];
  if (discoveryMode && fetchOrigin === origin && !outOfTime()) {
    uaProbe.default = probe.status;
    progress("probing AI user agents and origin variants");
    for (const [name, agent] of Object.entries(AI_PROBE_AGENTS)) {
      const r = await fetchFollowing(f, start.toString(), agent, timeoutMs, false);
      uaProbe[name] = r.status;
      if (delayMs) await sleep(delayMs);
    }
    for (const v of originVariants(origin)) {
      const r = await fetchFollowing(f, v, ua, timeoutMs, false);
      variants.push({ url: v, status: r.status, hops: r.chain.length, finalUrl: r.finalUrl, error: r.error });
    }
  }

  const crawlMeta: CrawlMeta = {
    mode: discoveryMode ? "discover" : "recheck",
    max,
    hitMax,
    queuedNotCrawled: queue.length,
    sitemapTotal: sitemap.urlCount,
    sitemapSampled,
    linkTargets: targetList.length,
    linkTargetsChecked: checked,
    linkCheckAborted,
    allowedHosts: policy.allowed(),
    refusedRequests: policy.refused.length,
    offsiteRedirects,
    requestsByHost: Object.fromEntries(policy.counts),
    robotsSkipped: robotsSkippedSet.size,
    ...(timeLimitHit ? { timeLimitHit } : {}),
  };

  return {
    origin,
    fetchOrigin,
    startedAt: new Date().toISOString(),
    robots,
    sitemap,
    llmsTxt,
    pages,
    linkStatus,
    linkFinal,
    uaProbe,
    originVariants: variants,
    crawl: crawlMeta,
    profile: opts.profile ?? "default",
  };
}
