import { allChecks } from "./checks/index.js";
import { indexablePages } from "./checks/helpers.js";
import type { BrokenLink } from "./checks/links.js";
import type { CrawlResult, Finding, PageData, Severity, SiteContext } from "./types.js";
import { renderTrend, type Trend } from "./history.js";
import { fmt, rating, THRESHOLDS, type CruxData, type MetricName } from "./providers/crux.js";
import type { GscData } from "./providers/gsc.js";
import { CAUSE_LABEL, CAUSE_RANK, CAUSE_WHY, CAUSES, causeOf, type Cause } from "./causes.js";
import { platformLabel, sitePlatform } from "./platform.js";
import { headlines } from "./plain.js";

const SEV: Severity[] = ["critical", "high", "medium", "low"];
const SEV_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** Human labels for the "passed" list. Checks without one fall back to the id. */
const LABELS: Record<string, string> = {
  "http.not-200": "Every sitemap and linked URL returns 200",
  "http.redirect-chain": "No redirect chains",
  "http.mixed-host": "Internal links use one scheme and host",
  "http.origin-redirect": "http, www and non-www all reach the site in one hop",
  "title.missing": "Every indexable page has a title",
  "title.duplicate": "Titles are unique",
  "title.length": "Titles are 10 to 70 characters",
  "title.generic": "No generic titles",
  "meta.description.missing": "Every indexable page has a meta description",
  "meta.description.duplicate": "Descriptions are unique",
  "meta.description.length": "Descriptions are 50 to 160 characters",
  "h1.missing": "Every page has an h1",
  "h1.multiple": "One h1 per page",
  "canonical.missing": "Every page has a canonical",
  "canonical.relative": "Canonicals are absolute",
  "canonical.mismatch": "No canonical loops or conflicts",
  "robots.noindex-in-sitemap": "No noindex pages in the sitemap",
  "robots.noindex-conflict": "Robots meta tags and headers agree; no Noindex in robots.txt",
  "robots.blocked-in-sitemap": "No robots-blocked pages in the sitemap",
  "robots.no-sitemap-directive": "robots.txt declares the sitemap",
  "robots.sitemap-404": "Declared sitemaps exist",
  "sitemap.missing": "Sitemap present",
  "sitemap.invalid": "Sitemap is valid XML",
  "sitemap.no-lastmod": "Sitemap carries lastmod",
  "sitemap.orphan": "Every indexable page is in the sitemap",
  "sitemap.lastmod-format": "Sitemap lastmod dates are W3C Datetime",
  "sitemap.curly-quotes": "No curly quotes in the sitemap",
  "links.broken-internal": "No broken internal links",
  "links.redirected-internal": "No internal links through redirects",
  "schema.invalid-json": "All JSON-LD parses",
  "schema.missing-context": "All JSON-LD has @context",
  "schema.home-missing-org": "Home page has Organization or WebSite schema",
  "og.missing": "Open Graph tags present",
  "og.image-unreachable": "og:image URLs resolve",
  "html.lang-missing": "html lang set",
  "html.viewport-missing": "Viewport meta present",
  "html.thin-server-html": "Indexable pages have substantive server HTML",
  "images.alt-missing": "Images have alt text",
  "images.dimensions-missing": "Images declare width and height",
  "hreflang.invalid-code": "hreflang codes are valid",
  "hreflang.no-self": "hreflang sets include the page itself",
  "hreflang.not-reciprocal": "hreflang links are reciprocal",
  "hreflang.target-not-200": "hreflang alternates resolve",
  "ai.bots-blocked": "AI search agents allowed in robots.txt",
  "ai.bots-blocked-at-edge": "AI crawlers not blocked at the edge",
  "ai.training-bots-blocked": "AI training crawlers allowed in robots.txt",
  "ai.pages-blocked-for-ai": "AI search agents may fetch every page Google may",
  "ai.snippet-blocked": "No nosnippet keeping pages out of AI Overviews",
  "ai.content-unstructured": "Long pages are split into sections",
  "schema.org-no-sameas": "Home Organization lists its other profiles (sameAs)",
  "schema.article-incomplete": "Articles carry headline, dates and author",
  "ai.llms-txt-missing": "llms.txt present",
  "ai.llms-txt-thin": "llms.txt has an H1 and links",
  "schema.product-incomplete": "Products carry name, image and an Offer with price, currency and stock",
  "schema.localbusiness-incomplete": "Local businesses carry name, address, phone and opening hours",
  "schema.service-incomplete": "Services say what, by whom and where",
  "schema.offer-unmarked": "Pages with a price and a buy or book action have Product, Offer or Service markup",
  "schema.page-missing": "Every indexable page has structured data",
};

export function summarise(findings: Finding[], ctx: SiteContext, durationMs: number): CrawlResult["summary"] {
  const bySeverity: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  let safeFixes = 0;
  for (const f of findings) {
    bySeverity[f.severity]++;
    if (f.fix.safe) safeFixes++;
  }
  const partial: string[] = [];
  if (ctx.crawl.hitMax) partial.push(`crawl stopped at --max ${ctx.crawl.max} with ${ctx.crawl.queuedNotCrawled} queued URLs left`);
  if (ctx.crawl.sitemapTotal > ctx.crawl.sitemapSampled && ctx.crawl.mode === "discover") partial.push(`sampled ${ctx.crawl.sitemapSampled} of ${ctx.crawl.sitemapTotal} sitemap URLs`);
  if (ctx.crawl.linkCheckAborted) partial.push(ctx.crawl.linkCheckAborted);
  if (ctx.crawl.timeLimitHit) partial.push(ctx.crawl.timeLimitHit);
  return {
    pages: ctx.pages.length,
    findings: findings.length,
    bySeverity,
    safeFixes,
    durationMs,
    ...(partial.length ? { partial: partial.join("; ") } : {}),
  };
}

function shortUrl(url: string, origin: string): string {
  return url.startsWith(origin) ? url.slice(origin.length) || "/" : url;
}

function section(url: string): string {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    return parts.length > 1 ? `/${parts[0]}/` : parts.length === 1 ? "/(top level)" : "/";
  } catch {
    return "/";
  }
}

export interface Scope {
  /** "site", "template" or "pages" */
  kind: "site" | "template" | "pages";
  label: string;
}

/**
 * Decide whether a group of findings is a per-page problem or a template problem.
 * Template: one path section holds 80%+ of the findings, and the findings cover 80%+ of that section's pages.
 */
export function scopeOf(fs: Finding[], pages: PageData[]): Scope {
  const html = pages.filter((p) => p.status === 200 && /html/i.test(p.contentType));
  const urls = new Set(fs.map((f) => f.url.replace(/\/$/, "")));
  const bySection = new Map<string, number>();
  for (const u of urls) bySection.set(section(u), (bySection.get(section(u)) ?? 0) + 1);
  const [top, count] = [...bySection.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["/", 0];
  const sectionPages = html.filter((p) => section(p.url) === top).length;
  if (count >= 5 && count >= urls.size * 0.8 && sectionPages > 0 && count >= sectionPages * 0.8 && sectionPages < html.length) {
    return { kind: "template", label: `template: ${top} (${count} of ${sectionPages} pages)` };
  }
  if (html.length >= 5 && urls.size >= html.length * 0.8) return { kind: "site", label: `site-wide (${urls.size} of ${html.length} pages)` };
  return { kind: "pages", label: `${urls.size} page${urls.size === 1 ? "" : "s"}` };
}

function groupById(findings: Finding[]): Map<string, Finding[]> {
  const byId = new Map<string, Finding[]>();
  for (const f of findings) {
    const arr = byId.get(f.id) ?? [];
    arr.push(f);
    byId.set(f.id, arr);
  }
  return byId;
}

function byTarget(fs: Finding[]): Map<string, { status: number; cause?: string; suggest?: string; pages: Set<string> }> {
  const m = new Map<string, { status: number; cause?: string; suggest?: string; pages: Set<string> }>();
  for (const f of fs) {
    const broken = (f.data?.broken as BrokenLink[] | undefined) ?? [];
    const redirected = (f.data?.redirected as { url: string; finalUrl: string }[] | undefined) ?? [];
    for (const b of broken) {
      const e = m.get(b.url) ?? { status: b.status, cause: b.cause, suggest: b.suggest, pages: new Set<string>() };
      e.pages.add(f.url);
      m.set(b.url, e);
    }
    for (const r of redirected) {
      const e = m.get(r.url) ?? { status: 301, cause: "redirect", suggest: r.finalUrl, pages: new Set<string>() };
      e.pages.add(f.url);
      m.set(r.url, e);
    }
  }
  return m;
}

export interface ReportOptions {
  /** List every row instead of the first 25 per check */
  full?: boolean;
  /** Comparison with the previous run, from history.jsonl */
  trend?: Trend | null;
}

/** A tiny text sparkline for a weekly series: lower is better for every CrUX metric. */
function spark(series: (number | null)[]): string {
  const vs = series.filter((v): v is number => v !== null);
  if (vs.length < 2) return "";
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const bars = "▁▂▃▄▅▆▇█";
  return series.map((v) => (v === null ? " " : bars[hi === lo ? 3 : Math.round(((v - lo) / (hi - lo)) * 7)])).join("");
}

export function renderCrux(c: CruxData, origin: string): string {
  const L: string[] = [];
  L.push("## Real users: Chrome UX Report");
  L.push("");
  if (c.origin) {
    const o = c.origin;
    L.push(`What real Chrome users on phones experienced, 75th percentile, 28-day windows. ${o.periods.length} weekly windows from ${o.periods[0] ?? "-"} to ${o.periods.at(-1) ?? "-"}.`);
    L.push("");
    L.push("| Metric | Now | Rating | Six months ago | Trend (oldest to newest) |");
    L.push("|---|---:|---|---:|---|");
    for (const m of ["lcp", "inp", "cls", "fcp", "ttfb"] as MetricName[]) {
      const s = o.p75[m];
      if (!s) continue;
      const now = [...s].reverse().find((v) => v !== null) ?? null;
      const then = s.find((v) => v !== null) ?? null;
      L.push(`| ${THRESHOLDS[m].label}${THRESHOLDS[m].core ? "" : " (diagnostic)"} | ${fmt(m, now)} | ${now === null ? "-" : rating(m, now)} | ${fmt(m, then)} | \`${spark(s)}\` |`);
    }
    L.push("");
  } else {
    L.push("No site-wide data: CrUX publishes only once a site has enough Chrome visitors over 28 days.");
    L.push("");
  }
  const pages = Object.entries(c.pages);
  if (pages.length) {
    L.push("| Page | LCP | INP | CLS |");
    L.push("|---|---:|---:|---:|");
    const worst = (r: Partial<Record<MetricName, number>>) => Math.max(...(["lcp", "inp", "cls"] as const).map((m) => (r[m] === undefined ? 0 : r[m]! / THRESHOLDS[m].good)));
    for (const [u, r] of pages.sort((a, b) => worst(b[1]) - worst(a[1]))) L.push(`| \`${shortUrl(u, origin)}\` | ${fmt("lcp", r.lcp)} | ${fmt("inp", r.inp)} | ${fmt("cls", r.cls)} |`);
    L.push("");
  }
  if (c.noData.length) {
    L.push(`${c.noData.length} key page${c.noData.length === 1 ? " has" : "s have"} too few Chrome visitors for page-level data.`);
    L.push("");
  }
  return L.join("\n");
}

/** Path only when the URL is on the site (www or not), the full URL otherwise. */
function pathOf(url: string, origin: string): string {
  try {
    const u = new URL(url);
    const bare = (h: string) => h.replace(/^www\./, "");
    return bare(u.hostname) === bare(new URL(origin).hostname) ? u.pathname + u.search : url;
  } catch {
    return url;
  }
}

export function renderGsc(g: GscData, origin: string): string {
  const L: string[] = [];
  const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
  L.push("## Search: Google Search Console");
  L.push("");
  L.push(
    `${g.source === "file" ? "From your Performance export" : `From the API, property \`${g.site}\``}${g.range ? `, ${g.range.start} to ${g.range.end}` : ""}: ` +
      `**${g.totals.clicks} clicks**, ${g.totals.impressions} impressions, ${pct(g.totals.ctr)} click-through, average position ${g.totals.position.toFixed(1)}. ${g.pagesWithTraffic} pages earned at least one click.`,
  );
  if (g.previousTotals) {
    const p = g.previousTotals;
    const ch = (a: number, b: number) => (a ? `${b >= a ? "+" : ""}${Math.round(((b - a) / a) * 100)}%` : "new");
    L.push("");
    L.push(`Against the 28 days before: clicks ${ch(p.clicks, g.totals.clicks)}, impressions ${ch(p.impressions, g.totals.impressions)}, position ${p.position.toFixed(1)} to ${g.totals.position.toFixed(1)}.`);
  }
  L.push("");
  if (g.topPages.length) {
    L.push("| Top page | Clicks | Impressions | CTR | Position |");
    L.push("|---|---:|---:|---:|---:|");
    for (const r of g.topPages.slice(0, 10)) L.push(`| \`${pathOf(r.key, origin)}\` | ${r.clicks}${r.previousClicks !== undefined ? ` (was ${r.previousClicks})` : ""} | ${r.impressions} | ${pct(r.ctr)} | ${r.position.toFixed(1)} |`);
    L.push("");
  }
  if (g.strikingDistance.length) {
    L.push("Striking distance: queries where the site sits on positions 8 to 20. A better title, a clearer section or an internal link from a strong page can move these onto page one.");
    L.push("");
    L.push("| Query | Impressions | Position | Clicks |");
    L.push("|---|---:|---:|---:|");
    for (const q of g.strikingDistance.slice(0, 10)) L.push(`| ${q.key.replace(/\|/g, "\\|")} | ${q.impressions} | ${q.position.toFixed(1)} | ${q.clicks} |`);
    L.push("");
  }
  return L.join("\n");
}

export interface Impact {
  clicks: number;
  impressions: number;
  /** True when the finding is about the whole site (robots.txt, sitemap, origin), so the site's totals apply */
  wholeSite: boolean;
  /**
   * Affected pages that earn no clicks in Search Console. Asked for on r/webdev: low visibility can be the result of
   * the very problem being reported, so these are potential to unlock, not pages that do not matter.
   */
  untapped: number;
}

/**
 * Search Console clicks and impressions on the pages a group of findings touches. Asked for on r/webdev:
 * a fix that matters commercially beats one that only clears a warning. Null without Search Console data.
 */
export function impactOf(fs: Finding[], ctx: SiteContext, gsc: GscData | null | undefined): Impact | null {
  const stats = gsc?.pageStats;
  if (!gsc || !stats) return null;
  const urls = new Set(fs.map((f) => f.url.replace(/\/$/, "")));
  let clicks = 0;
  let impressions = 0;
  let untapped = 0;
  const pageUrls = new Set(ctx.pages.filter((p) => /html/i.test(p.contentType)).map((p) => p.url.replace(/\/$/, "")));
  // Only pages that answer 200 can have potential to unlock; a dead page earning nothing is just dead.
  const livePages = new Set(ctx.pages.filter((p) => p.status === 200 && /html/i.test(p.contentType)).map((p) => p.url.replace(/\/$/, "")));
  for (const u of urls) {
    const e = stats[u];
    if (livePages.has(u) && !e?.clicks) untapped++;
    if (!e) continue;
    clicks += e.clicks;
    impressions += e.impressions;
  }
  // A finding on robots.txt, the sitemap or llms.txt is a site-level problem, so the whole site's traffic is at stake.
  const siteLevel = [...urls].some((u) => !pageUrls.has(u) && !stats[u]);
  if (siteLevel) return { clicks: gsc.totals.clicks, impressions: gsc.totals.impressions, wholeSite: true, untapped: 0 };
  return { clicks, impressions, wholeSite: false, untapped };
}

function impactCell(i: Impact | null): string {
  if (!i) return "";
  const pages = (n: number) => `${n} page${n === 1 ? "" : "s"}`;
  if (!i.clicks && !i.impressions) return `untapped: no search traffic yet${i.untapped ? ` on ${pages(i.untapped)}` : ""}`;
  const base = `protect: ${i.clicks} clicks, ${i.impressions} impressions${i.wholeSite ? " (whole site)" : ""}`;
  return i.untapped ? `${base}; untapped: ${pages(i.untapped)} with no clicks` : base;
}

export function renderReport(result: CrawlResult, opts: ReportOptions = {}): string {
  const { context: ctx, findings, summary } = result;
  const origin = ctx.origin;
  const L: string[] = [];
  const html = ctx.pages.filter((p) => p.status === 200 && /html/i.test(p.contentType));
  const indexable = indexablePages(ctx);
  const home = html.find((p) => new URL(p.url).pathname === "/");

  L.push(`# ShipSEO report: ${origin}`);
  L.push("");
  L.push(
    `Crawled ${summary.pages} pages (${indexable.length} indexable) in ${(summary.durationMs / 1000).toFixed(1)}s on ${ctx.startedAt.slice(0, 16).replace("T", " ")} UTC.` +
      (summary.partial ? ` **Partial crawl:** ${summary.partial}.` : ""),
  );
  L.push("");
  L.push(`**${summary.findings} findings.** ${summary.safeFixes} can be fixed safely today, ${summary.findings - summary.safeFixes} need a decision.`);
  L.push("");
  const head = headlines(result);
  if (head.blocked) L.push(`> **Fix this first.** ${head.blocked}`, "");
  if (head.fewPages) L.push(`> **Only part of the site was checked.** ${head.fewPages}`, "");
  const cut = ctx.pages.filter((p) => p.parseLimited);
  if (cut.length) L.push(`> **Not every page was read in full.** ${cut.length === 1 ? `${cut[0].url} has` : `${cut.length} pages have`} ${cut[0].parseLimited?.replace(/;.*/, "")}, so ShipSEO stopped reading ${cut.length === 1 ? "it" : "them"} there to stay safe. Findings for the rest of ${cut.length === 1 ? "that page" : "those pages"} may be missing.`, "");

  // Site profile
  const sections = new Map<string, number>();
  for (const p of html) sections.set(section(p.url), (sections.get(section(p.url)) ?? 0) + 1);
  const topSections = [...sections.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const inSitemap = indexable.filter((p) => p.inSitemap).length;
  const aiRobots = ctx.robots.found
    ? `search agents ${findings.some((f) => f.id === "ai.bots-blocked") ? "blocked" : findings.some((f) => f.id === "ai.pages-blocked-for-ai") ? "partly blocked" : "allowed"} in robots.txt, training crawlers ${findings.some((f) => f.id === "ai.training-bots-blocked") ? "blocked" : "allowed"}`
    : "no robots.txt";
  const aiEdge = ctx.uaProbe.default === undefined ? "" : findings.some((f) => f.id === "ai.bots-blocked-at-edge") ? ", blocked at the edge" : ", allowed at the edge";
  L.push("## Site");
  L.push("");
  // Without a home page answer, the framework most pages agree on, not the first page that matched anything.
  const votes = new Map<string, number>();
  for (const p of html) if (p.framework) votes.set(p.framework, (votes.get(p.framework) ?? 0) + 1);
  const top = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  // A website builder found by its asset hosts wins over the generator's first word, which reads "Starfield"
  // on GoDaddy and "Site" on WordPress sites running Site Kit. fixes.md uses the same detection.
  const builder = sitePlatform(ctx).platform;
  const platform = builder && builder !== "other" ? platformLabel(builder) : (home?.framework ?? (top && top[1] * 2 > html.length ? top[0] : null));
  L.push(`- Platform: ${platform ?? "not detected"}${home?.generator ? ` (generator: ${home.generator})` : ""}`);
  L.push(`- Sections crawled: ${topSections.map(([s, n]) => `${s} ${n}`).join(", ")}`);
  L.push(`- Sitemap: ${ctx.sitemap.found ? `${ctx.sitemap.urlCount} URLs${ctx.sitemap.valid ? "" : " (invalid)"}, ${ctx.sitemap.lastmodCount ? "with" : "no"} lastmod; ${inSitemap} of ${indexable.length} crawled indexable pages are listed` : "not found"}`);
  L.push(`- robots.txt: ${ctx.robots.found ? `${ctx.robots.groups.length} group${ctx.robots.groups.length === 1 ? "" : "s"}, ${ctx.robots.sitemaps.length} Sitemap line${ctx.robots.sitemaps.length === 1 ? "" : "s"}` : "not found"}`);
  L.push(`- AI crawlers: ${aiRobots}${aiEdge}; llms.txt ${ctx.llmsTxt.found ? `present (${ctx.llmsTxt.linkCount} links)` : "missing"}`);
  if (ctx.originVariants.length) {
    const bad = ctx.originVariants.filter((v) => v.hops > 1 || v.status !== 200 || v.finalUrl.replace(/\/$/, "") !== origin);
    L.push(`- Origin variants (http, www): ${bad.length ? `${bad.length} of ${ctx.originVariants.length} need a redirect fix` : "all reach the site in one hop"}`);
  }
  if (ctx.crawl.robotsSkipped) L.push(`- Skipped because robots.txt disallows them: ${ctx.crawl.robotsSkipped} URL${ctx.crawl.robotsSkipped === 1 ? "" : "s"} (use --ignore-robots on your own site to include them)`);
  if (ctx.crawl.linkTargets) L.push(`- Internal link targets checked: ${ctx.crawl.linkTargetsChecked} of ${ctx.crawl.linkTargets}`);
  const off = ctx.crawl.offsiteRedirects ?? 0;
  const refusedOther = ctx.crawl.refusedRequests - off;
  const parts: string[] = [];
  if (off) parts.push(`${off} redirect${off === 1 ? "" : "s"} left the site and ${off === 1 ? "was" : "were"} not followed`);
  if (refusedOther) parts.push(`${refusedOther} off-site request${refusedOther === 1 ? "" : "s"} refused`);
  L.push(`- Hosts contacted: ${ctx.crawl.allowedHosts.join(", ")}${parts.length ? `; ${parts.join("; ")}` : "; nothing off-site"}`);
  L.push("");

  if (result.deep) {
    L.push("## Deep checks");
    L.push("");
    L.push(`Budget $${result.deep.budgetUsd.toFixed(2)}. Your keys, your spend; nothing was sent anywhere except to the providers below.`);
    L.push("");
    L.push("| Provider | Ran | Requests | Spent | Findings | Notes |");
    L.push("|---|---|---:|---:|---:|---|");
    for (const d of result.deep.providers) L.push(`| ${d.provider} | ${d.ran ? "yes" : "no"} | ${d.requests} | ${d.usdSpent ? `$${d.usdSpent.toFixed(3)}` : "free"} | ${d.findings} | ${d.notes.slice(0, 3).join("; ").replace(/\|/g, "\\|")}${d.notes.length > 3 ? ` (+${d.notes.length - 3} more)` : ""} |`);
    L.push("");
    if (result.deep.data.crux) L.push(renderCrux(result.deep.data.crux as CruxData, origin));
    if (result.deep.data.gsc) L.push(renderGsc(result.deep.data.gsc as GscData, origin));
  } else {
    L.push("Deeper checks are available, most of them free: real-user Core Web Vitals and their trend (Chrome UX Report), your own clicks and queries joined to this crawl (Search Console, or just pass an export with `--gsc`), rankings and AI search citations. Run `shipseo connect`.");
    L.push("");
  }

  if (opts.trend) L.push(renderTrend(opts.trend));

  const byId = groupById(findings);
  const gsc = (result.deep?.data.gsc as GscData | undefined) ?? null;
  const rows = [...byId.entries()].map(([id, fs]) => ({
    id,
    fs,
    sev: fs[0].severity,
    safe: fs[0].fix.safe,
    scope: scopeOf(fs, ctx.pages),
    cause: causeOf(id) as Cause,
    impact: impactOf(fs, ctx, gsc),
  }));
  // Cause first (what stops indexing, then mixed signals, then appearance, then housekeeping), then severity, then the
  // traffic the affected pages earn when Search Console data is there. Severity stays ahead of traffic on purpose: a
  // page that is wrongly noindexed earns nothing, so its traffic says nothing about how much the fix is worth.
  const order = (a: (typeof rows)[0], b: (typeof rows)[0]) =>
    CAUSE_RANK[a.cause] - CAUSE_RANK[b.cause] ||
    SEV_RANK[a.sev] - SEV_RANK[b.sev] ||
    (b.impact?.clicks ?? 0) - (a.impact?.clicks ?? 0) ||
    (b.impact?.impressions ?? 0) - (a.impact?.impressions ?? 0) ||
    b.fs.length - a.fs.length;

  if (rows.length) {
    L.push("## By cause");
    L.push("");
    L.push(
      "Read top to bottom. The first group is usually short, and nothing else matters for a page until it is fixed." +
        (gsc ? " Within each group, worst first; among equally serious checks, the ones touching the pages that earn the most search traffic come first. \"Protect\" is traffic the pages already earn; \"untapped\" is pages that earn nothing yet, which a blocker may be the reason for." : " Add a Search Console export with `--gsc` to rank each group by the traffic the affected pages earn."),
    );
    L.push("");
    let n = 0;
    for (const c of CAUSES) {
      const rs = rows.filter((r) => r.cause === c).sort(order);
      if (!rs.length) continue;
      n++;
      L.push(`### ${n}. ${CAUSE_LABEL[c]} (${rs.length} check${rs.length === 1 ? "" : "s"})`);
      L.push("");
      L.push(CAUSE_WHY[c]);
      L.push("");
      L.push(gsc ? "| Check | Severity | Scope | Search traffic on affected pages |" : "| Check | Severity | Scope |");
      L.push(gsc ? "|---|---|---|---|" : "|---|---|---|");
      for (const r of rs) L.push(`| \`${r.id}\` | ${r.sev} | ${r.scope.label} |${gsc ? ` ${impactCell(r.impact)} |` : ""}`);
      L.push("");
    }
    if (gsc) {
      // Low traffic can be the symptom, not a sign the page does not matter.
      const held = rows.filter((r) => (r.cause === "blocks" || r.cause === "signals") && r.impact && r.impact.untapped > 0).sort(order);
      if (held.length) {
        L.push(
          `**Untapped potential.** ${held.map((r) => `\`${r.id}\` (${r.impact!.untapped} page${r.impact!.untapped === 1 ? "" : "s"})`).join(", ")} ${held.length === 1 ? "sits" : "sit"} on pages that earn no clicks in Search Console. ` +
            "That can be the result of the problem itself, so these are traffic to unlock, not pages to ignore. Protect what already earns; unlock what is held back.",
        );
        L.push("");
      }
    }
  }

  const actionTable = (title: string, rs: typeof rows, intro: string) => {
    L.push(`## ${title}`);
    L.push("");
    if (!rs.length) {
      L.push("Nothing here.");
      L.push("");
      return;
    }
    L.push(intro);
    L.push("");
    L.push("| Check | Severity | Scope | Fix |");
    L.push("|---|---|---|---|");
    for (const r of rs.sort(order)) L.push(`| \`${r.id}\` | ${r.sev} | ${r.scope.label} | ${r.fs[0].fix.recipe.replace(/\|/g, "\\|")} |`);
    L.push("");
  };

  actionTable("Ship today", rows.filter((r) => r.safe), "Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.");
  actionTable(
    "Needs a decision",
    rows.filter((r) => !r.safe && r.sev !== "low"),
    "Changes an existing value or a policy. The recipe is the recommendation; the owner decides.",
  );
  actionTable("Low priority", rows.filter((r) => !r.safe && r.sev === "low"), "Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.");

  // Passed
  const fired = new Set(byId.keys());
  const quiet = allChecks.filter((c) => !fired.has(c.id));
  // A check with nothing to look at (no products, no articles) has not passed; say so instead.
  const idle = quiet.filter((c) => c.applies && !c.applies(ctx)).map((c) => c.id);
  const passed = quiet.map((c) => c.id).filter((id) => !idle.includes(id));
  L.push("## Passed");
  L.push("");
  L.push(`${passed.length} of ${allChecks.length} checks found nothing:`);
  L.push("");
  for (const id of passed) L.push(`- ${LABELS[id] ?? id}`);
  L.push("");
  if (idle.length) {
    L.push(`Nothing to check for ${idle.length} more, because the site has none of what they look at:`);
    L.push("");
    for (const id of idle) L.push(`- ${LABELS[id] ?? id}`);
    L.push("");
  }

  // Severity table
  L.push("## Counts");
  L.push("");
  L.push("| Severity | Findings |");
  L.push("|---|---:|");
  for (const s of SEV) L.push(`| ${s} | ${summary.bySeverity[s]} |`);
  L.push("");

  // Details
  L.push("## Details");
  L.push("");
  const cap = opts.full ? Infinity : 25;
  for (const r of rows.sort(order)) {
    L.push(`### \`${r.id}\` (${r.sev}, ${r.fs.length}, ${r.scope.label})`);
    L.push("");
    L.push(`**Fix:** ${r.fs[0].fix.recipe}`);
    L.push("");
    L.push(`**Verify:** ${r.fs[0].verify}`);
    L.push("");
    if (r.id.startsWith("links.")) {
      const targets = [...byTarget(r.fs).entries()].sort((a, b) => b[1].pages.size - a[1].pages.size);
      L.push(`By target (${targets.length} distinct URLs explain ${r.fs.length} pages):`);
      L.push("");
      L.push("| Target | Status | Cause | Replacement | Linked from |");
      L.push("|---|---|---|---|---:|");
      for (const [t, e] of targets.slice(0, cap)) L.push(`| \`${shortUrl(t, origin)}\` | ${e.status || "no response"} | ${e.cause ?? ""} | ${e.suggest ? `\`${shortUrl(e.suggest, origin)}\`` : ""} | ${e.pages.size} |`);
      if (targets.length > cap) L.push(`| and ${targets.length - cap} more | | | | |`);
      L.push("");
    }
    const shown = r.fs.slice(0, cap);
    for (const f of shown) L.push(`- \`${shortUrl(f.url, origin)}\`${f.noindex ? " (noindex)" : ""}: ${f.evidence}`);
    if (r.fs.length > shown.length) L.push(`- and ${r.fs.length - shown.length} more (run with --full)`);
    L.push("");
  }

  if (!findings.length) {
    L.push("No findings. Nothing to ship.");
    L.push("");
  }

  return L.join("\n");
}
