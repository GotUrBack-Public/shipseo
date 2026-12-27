import { createSign } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import type { Finding, PageData, SiteContext } from "../types.js";
import { finding } from "../checks/helpers.js";
import { readGscExport, type GscRow } from "../gsc-file.js";
import { baseUrl, type DeepProvider } from "./types.js";

/**
 * Google Search Console: what people actually searched, clicked and saw, joined to what the crawl found.
 *
 * Three ways in, easiest first:
 *  - SHIPSEO_GSC_FILE (or --gsc): a Performance report export, zip or CSV. No API, no network.
 *  - SHIPSEO_GSC_TOKEN: an OAuth access token with the webmasters.readonly scope, e.g. from gcloud.
 *  - SHIPSEO_GSC_CREDENTIALS: a service account key (path or JSON). Add the service account's email as a
 *    restricted user on the property in Search Console. Free; signed locally, no extra dependency.
 * Optional SHIPSEO_GSC_SITE picks the property (sc-domain:example.com or https://example.com/). Without it,
 * ShipSEO tries the domain property, then the URL-prefix property for the crawled origin.
 *
 * The value is the join: a page that earned clicks and now 404s is worth more than any crawl-only finding.
 */

const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
/**
 * Search Console's final data lags by about two to three days, so the window ends three days ago.
 * That lag is from experience, not a documented number.
 */
const LAG_DAYS = 3;
const WINDOW_DAYS = 28;
/** Pages with traffic that the crawl did not fetch, re-fetched to see whether they still work. */
const STATUS_CHECKS = 40;

/**
 * Rough organic CTR by position for a plain blue link. A judgement, built from public click-curve studies;
 * real CTR varies a lot by query type, rich results and AI Overviews. Used only to spot titles that badly
 * under-perform, at half this curve.
 */
const EXPECTED_CTR = [0, 0.28, 0.15, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018];
const LOW_CTR_MIN_IMPRESSIONS = 300;
const DROP_MIN_CLICKS = 20;
const DROP_SHARE = 0.5;

export interface GscData {
  source: "file" | "api";
  site?: string;
  range: { start: string; end: string } | null;
  totals: { clicks: number; impressions: number; ctr: number; position: number };
  previousTotals?: { clicks: number; impressions: number; ctr: number; position: number };
  /** Top pages by clicks (capped, to keep before.json small) */
  topPages: (GscRow & { previousClicks?: number })[];
  /** Queries on positions 8 to 20 with real impressions: a nudge from page two to page one */
  strikingDistance: GscRow[];
  topQueries: GscRow[];
  pagesWithTraffic: number;
  /** Clicks and impressions per on-site page (crawl origin, no trailing slash), used to rank findings by the traffic they touch. Capped at 5,000 pages. */
  pageStats?: Record<string, { clicks: number; impressions: number }>;
}

interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number, from = new Date()) => new Date(from.getTime() - n * 86400000);
const trim = (u: string) => u.replace(/\/$/, "");
const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

export function signJwt(sa: ServiceAccount, now = Math.floor(Date.now() / 1000)): string {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: sa.token_uri ?? "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  return `${header}.${claims}.${b64url(signer.sign(sa.private_key))}`;
}

function loadServiceAccount(v: string): ServiceAccount {
  const text = v.trim().startsWith("{") ? v : existsSync(v) ? readFileSync(v, "utf8") : null;
  if (text === null) throw new Error(`SHIPSEO_GSC_CREDENTIALS: no file at ${v}`);
  const sa = JSON.parse(text) as ServiceAccount;
  if (!sa.client_email || !sa.private_key) throw new Error("SHIPSEO_GSC_CREDENTIALS is not a service account key (needs client_email and private_key)");
  return sa;
}

function totalsOf(rows: GscRow[]) {
  const clicks = rows.reduce((a, r) => a + r.clicks, 0);
  const impressions = rows.reduce((a, r) => a + r.impressions, 0);
  const position = impressions ? rows.reduce((a, r) => a + r.position * r.impressions, 0) / impressions : 0;
  return { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position: Math.round(position * 10) / 10 };
}

const sameHost = (a: string, b: string) => a.toLowerCase().replace(/^www\./, "") === b.toLowerCase().replace(/^www\./, "");

/** Map a Search Console page URL onto the crawled site. Returns null for other hosts (a domain property can span subdomains). */
function onSite(url: string, ctx: SiteContext): string | null {
  try {
    const u = new URL(url);
    const o = new URL(ctx.origin);
    if (!sameHost(u.hostname, o.hostname)) return null;
    return o.origin + u.pathname + u.search;
  } catch {
    return null;
  }
}

/** Per-page clicks and impressions keyed the way findings are, for impact ranking. */
function pageStatsOf(pages: GscRow[], ctx: SiteContext): Record<string, { clicks: number; impressions: number }> {
  const out: Record<string, { clicks: number; impressions: number }> = {};
  for (const r of pages.slice(0, 5000)) {
    const url = onSite(r.key, ctx);
    if (!url) continue;
    const k = trim(url);
    const e = out[k] ?? { clicks: 0, impressions: 0 };
    e.clicks += r.clicks;
    e.impressions += r.impressions;
    out[k] = e;
  }
  return out;
}

export interface GscInput {
  source: "file" | "api";
  site?: string;
  range: { start: string; end: string } | null;
  pages: GscRow[];
  previousPages?: GscRow[];
  queries: GscRow[];
}

/** Join Search Console rows to the crawl. Pure apart from `status`, which re-fetches pages the crawl did not see. */
export async function analyseGsc(ctx: SiteContext, input: GscInput, status: (url: string) => Promise<number | null>): Promise<{ findings: Finding[]; data: GscData; notes: string[] }> {
  const findings: Finding[] = [];
  const notes: string[] = [];
  const byUrl = new Map<string, PageData>();
  for (const p of ctx.pages) {
    byUrl.set(trim(p.url), p);
    byUrl.set(trim(p.requestedUrl), p);
  }
  const prev = new Map((input.previousPages ?? []).map((r) => [trim(r.key), r]));
  const pages = [...input.pages].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
  const offSite = pages.filter((r) => !onSite(r.key, ctx)).length;
  if (offSite) notes.push(`${offSite} Search Console pages are on other hosts and were left out`);
  const complete = !ctx.crawl.hitMax && !(ctx.crawl.sitemapTotal > ctx.crawl.sitemapSampled);

  let checked = 0;
  for (const r of pages) {
    const url = onSite(r.key, ctx);
    if (!url || (r.clicks === 0 && r.impressions < 50)) continue;
    const page = byUrl.get(trim(url));
    const traffic = `${r.clicks} clicks and ${r.impressions} impressions in Search Console`;
    let code: number | null = page ? (trim(page.url) === trim(url) || !page.redirectChain.length ? page.status : 301) : (ctx.linkStatus[url] ?? ctx.linkStatus[trim(url)] ?? null);
    if (code === null && checked < STATUS_CHECKS) {
      checked++;
      code = await status(url);
    }
    if (code !== null && code >= 400) {
      findings.push(
        finding(
          "gsc.traffic-page-broken",
          r.clicks >= 10 ? "critical" : "high",
          url,
          `Returns ${code} but earned ${traffic}`,
          { kind: "redirect", recipe: "Restore the page, or 301 it to the closest live page. Search traffic to a dead URL is lost until Google drops it.", safe: true },
          "Re-run: the URL returns 200 or one 301 to a live page",
          { status: code, clicks: r.clicks, impressions: r.impressions },
        ),
      );
      continue;
    }
    if (page && page.status === 200 && /noindex/i.test(`${page.robotsMeta ?? ""} ${page.xRobotsTag ?? ""}`)) {
      findings.push(
        finding(
          "gsc.traffic-page-noindex",
          "high",
          url,
          `Now carries noindex but earned ${traffic}`,
          { kind: "robots", recipe: "If the noindex is a mistake (a template flag, a staging setting that leaked), remove it. If it is deliberate, expect this traffic to go.", safe: false },
          "Re-run: the page has no noindex, or the owner confirmed it is intended",
          { clicks: r.clicks, impressions: r.impressions },
        ),
      );
      continue;
    }
    if (!page && code === 200 && complete && r.clicks >= 5) {
      findings.push(
        finding(
          "gsc.traffic-page-orphan",
          "medium",
          url,
          `Live and earned ${traffic}, but no crawled page links to it and it is not in the sitemap`,
          { kind: "links", recipe: "Add the page to the sitemap and link to it from its section or a related page, so Google keeps finding it.", safe: true },
          "Re-run: the crawl reaches the page from the home page or the sitemap",
          { clicks: r.clicks, impressions: r.impressions },
        ),
      );
    }
    const pos = Math.round(r.position);
    if (page && page.status === 200 && pos >= 1 && pos <= 10 && r.impressions >= LOW_CTR_MIN_IMPRESSIONS && r.ctr < EXPECTED_CTR[pos] / 2) {
      findings.push(
        finding(
          "gsc.low-ctr",
          "low",
          url,
          `${(r.ctr * 100).toFixed(1)}% click-through at average position ${r.position.toFixed(1)} from ${r.impressions} impressions; a plain result there usually gets about ${Math.round(EXPECTED_CTR[pos] * 100)}% (rough benchmark)${page.title ? `. Title: "${page.title}"` : ""}`,
          { kind: "metadata", recipe: "Rewrite the title and meta description to answer the query people see it for. Check the page's top queries in Search Console first; a rich result or AI Overview above it can also explain low CTR.", safe: false },
          "Re-check in Search Console 28 days after the change: CTR up at a similar position",
          { ctr: r.ctr, position: r.position, impressions: r.impressions, expected: EXPECTED_CTR[pos] },
        ),
      );
    }
    const before = prev.get(trim(r.key));
    if (before && before.clicks >= DROP_MIN_CLICKS && r.clicks < before.clicks * DROP_SHARE) {
      findings.push(
        finding(
          "gsc.clicks-dropped",
          "medium",
          url,
          `Clicks fell from ${before.clicks} to ${r.clicks} between the previous ${WINDOW_DAYS} days and the last ${WINDOW_DAYS} (position ${before.position.toFixed(1)} to ${r.position.toFixed(1)})`,
          { kind: "content", recipe: "Check what changed on the page (title, content, canonical, internal links) and whether a competitor or AI Overview took the top spot. Compare its queries across both periods in Search Console.", safe: false },
          "Re-run with Search Console connected: clicks recover",
          { previousClicks: before.clicks, clicks: r.clicks, previousPosition: before.position, position: r.position },
        ),
      );
    }
  }
  // Pages that had clicks before and none now do not appear in the current rows at all.
  for (const [k, before] of prev) {
    if (before.clicks < DROP_MIN_CLICKS || pages.some((r) => trim(r.key) === k)) continue;
    const url = onSite(before.key, ctx);
    if (!url) continue;
    findings.push(
      finding(
        "gsc.clicks-dropped",
        "medium",
        url,
        `Had ${before.clicks} clicks in the previous ${WINDOW_DAYS} days and none in the last ${WINDOW_DAYS}`,
        { kind: "content", recipe: "Check whether the page still exists, still returns 200 and is still indexable, then compare its queries across both periods in Search Console.", safe: false },
        "Re-run with Search Console connected: clicks recover",
        { previousClicks: before.clicks, clicks: 0 },
      ),
    );
  }

  const queries = [...input.queries].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
  const totals = input.pages.length ? totalsOf(input.pages) : totalsOf(input.queries);
  const data: GscData = {
    source: input.source,
    ...(input.site ? { site: input.site } : {}),
    range: input.range,
    totals,
    ...(input.previousPages ? { previousTotals: totalsOf(input.previousPages) } : {}),
    topPages: pages.slice(0, 20).map((r) => ({ ...r, ...(prev.has(trim(r.key)) ? { previousClicks: prev.get(trim(r.key))!.clicks } : {}) })),
    strikingDistance: queries
      .filter((q) => q.position >= 8 && q.position <= 20 && q.impressions >= 50)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 15),
    topQueries: queries.slice(0, 20),
    pagesWithTraffic: input.pages.filter((r) => r.clicks > 0).length,
    pageStats: pageStatsOf(pages, ctx),
  };
  return { findings, data, notes };
}

export const gsc: DeepProvider = {
  id: "gsc",
  name: "Google Search Console",
  hosts: ["oauth2.googleapis.com", "searchconsole.googleapis.com"],
  hostsFor: (env) => (env.SHIPSEO_GSC_FILE && !env.SHIPSEO_GSC_TOKEN && !env.SHIPSEO_GSC_CREDENTIALS ? [] : gsc.hosts),
  envVars: ["SHIPSEO_GSC_CREDENTIALS"],
  defaultBase: "https://searchconsole.googleapis.com/webmasters/v3",
  connected: (env) => Boolean(env.SHIPSEO_GSC_FILE || env.SHIPSEO_GSC_TOKEN || env.SHIPSEO_GSC_CREDENTIALS),
  estimate: (_ctx, env) =>
    env.SHIPSEO_GSC_FILE && !env.SHIPSEO_GSC_TOKEN && !env.SHIPSEO_GSC_CREDENTIALS
      ? { requests: 0, usd: 0, note: "reads your Search Console export, no API calls" }
      : { requests: 3, usd: 0, note: `last ${WINDOW_DAYS} days against the ${WINDOW_DAYS} before, free API` },
  async run({ ctx, env, fetch, cache, log }) {
    const notes: string[] = [];
    let requests = 0;
    // Status checks for pages Search Console knows and the crawl did not reach. Same-origin only, no redirects followed.
    const status = async (url: string): Promise<number | null> => {
      try {
        const r = await fetch(url, { redirect: "manual", headers: { "user-agent": "ShipSEO (+https://github.com/nate-dawg-519/shipseo)" } });
        await r.body?.cancel();
        return r.status;
      } catch {
        return null;
      }
    };

    let input: GscInput;
    if (env.SHIPSEO_GSC_FILE && !env.SHIPSEO_GSC_TOKEN && !env.SHIPSEO_GSC_CREDENTIALS) {
      const f = readGscExport(env.SHIPSEO_GSC_FILE);
      log(`gsc: read ${f.pages.length} pages and ${f.queries.length} queries from ${f.files.join(", ")}`);
      if (!f.pages.length) notes.push("The export has no Pages.csv, so page-level checks were skipped. Export from Performance > Search results with the Pages tab available");
      input = { source: "file", range: f.range, pages: f.pages, queries: f.queries };
    } else {
      let token = env.SHIPSEO_GSC_TOKEN;
      if (!token) {
        const sa = loadServiceAccount(env.SHIPSEO_GSC_CREDENTIALS!);
        requests++;
        const r = await fetch(sa.token_uri ?? "https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: signJwt(sa) }).toString(),
        });
        const j = (await r.json()) as { access_token?: string; error_description?: string; error?: string };
        if (!r.ok || !j.access_token) {
          notes.push(`Google refused the service account: ${j.error_description ?? j.error ?? r.status}`);
          return { findings: [], requestsMade: requests, usdSpent: 0, notes };
        }
        token = j.access_token;
      }
      const end = daysAgo(LAG_DAYS);
      const cur = { start: iso(daysAgo(WINDOW_DAYS - 1, end)), end: iso(end) };
      const prevEnd = daysAgo(WINDOW_DAYS, end);
      const prv = { start: iso(daysAgo(WINDOW_DAYS - 1, prevEnd)), end: iso(prevEnd) };
      const host = new URL(ctx.origin).hostname.replace(/^www\./, "");
      const candidates = env.SHIPSEO_GSC_SITE ? [env.SHIPSEO_GSC_SITE] : [`sc-domain:${host}`, `${trim(ctx.origin)}/`];

      const query = async (site: string, range: { start: string; end: string }, dimension: "page" | "query", rowLimit: number): Promise<{ status: number; rows: GscRow[]; error?: string }> => {
        const body = { startDate: range.start, endDate: range.end, dimensions: [dimension], rowLimit, type: "web" };
        const cacheKey = `gsc:${site}:${JSON.stringify(body)}`;
        const hit = cache.get<GscRow[]>(cacheKey);
        if (hit) return { status: 200, rows: hit };
        requests++;
        const r = await fetch(`${baseUrl(gsc, env)}/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
          method: "POST",
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        const j = (await r.json()) as { rows?: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[]; error?: { message?: string } };
        if (!r.ok) return { status: r.status, rows: [], error: j.error?.message };
        const rows = (j.rows ?? []).map((x) => ({ key: x.keys[0], clicks: x.clicks, impressions: x.impressions, ctr: x.ctr, position: x.position }));
        cache.set(cacheKey, rows);
        return { status: 200, rows };
      };

      let site: string | null = null;
      let pages: GscRow[] = [];
      const refused: string[] = [];
      for (const s of candidates) {
        const r = await query(s, cur, "page", 25000);
        if (r.status === 200) {
          site = s;
          pages = r.rows;
          break;
        }
        refused.push(`${s} (${r.status}${r.error ? `: ${r.error}` : ""})`);
      }
      if (!site) {
        notes.push(`No Search Console property this account can read: tried ${refused.join(", ")}. Add the service account email as a user on the property, or set SHIPSEO_GSC_SITE`);
        return { findings: [], requestsMade: requests, usdSpent: 0, notes };
      }
      const previous = await query(site, prv, "page", 25000);
      const queries = await query(site, cur, "query", 1000);
      log(`gsc: ${site}, ${pages.length} pages, ${queries.rows.length} queries, ${cur.start} to ${cur.end}`);
      input = { source: "api", site, range: cur, pages, previousPages: previous.status === 200 ? previous.rows : undefined, queries: queries.rows };
    }

    const a = await analyseGsc(ctx, input, status);
    return { findings: a.findings, data: a.data as unknown as Record<string, unknown>, requestsMade: requests, usdSpent: 0, notes: [...notes, ...a.notes] };
  },
};
