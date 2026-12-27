/**
 * Changes asked for on Reddit in December 2026 (round two):
 *  - group findings by cause: stops indexing, mixed signals, how you show up, housekeeping
 *  - flag robots meta tags and X-Robots-Tag headers that disagree, and robots.txt Noindex lines
 *  - rank findings by the Search Console traffic of the pages they touch
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allChecks, audit, renderReport } from "../src/index.js";
import { causeCounts, causeOf, CAUSES } from "../src/causes.js";
import { hasNoindex } from "../src/checks/helpers.js";
import { impactOf } from "../src/report.js";
import { fixGuidesAsset } from "../src/plain.js";
import type { CrawlResult, PageData } from "../src/types.js";
import type { GscData } from "../src/providers/gsc.js";
import { page, serve, type Running, type Site } from "./helpers/server.js";

interface Knobs {
  /** robots meta content on /about/ */
  meta?: string;
  /** googlebot meta content on /about/ */
  googlebot?: string;
  /** X-Robots-Tag header on /about/ */
  header?: string;
  /** extra robots.txt lines */
  robotsExtra?: string;
  /** leave /about/ out of the sitemap */
  aboutNotInSitemap?: boolean;
}

function site(origin: string, k: Knobs = {}): Site {
  const urls = ["/", ...(k.aboutNotInSitemap ? [] : ["/about/"])];
  const extraHead = [k.meta ? `<meta name="robots" content="${k.meta}">` : "", k.googlebot ? `<meta name="googlebot" content="${k.googlebot}">` : ""].join("");
  return {
    "/robots.txt": { body: `User-agent: *\nAllow: /\n${k.robotsExtra ?? ""}\nSitemap: ${origin}/sitemap.xml\n` },
    "/sitemap.xml": {
      body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${origin}${u}</loc><lastmod>2026-10-01</lastmod></url>`).join("")}</urlset>`,
    },
    "/": { body: page({ title: "Smith Plumbing, a family plumbing firm in Leeds", canonical: `${origin}/`, links: ["/about/"] }) },
    "/about/": {
      body: page({ title: "About Smith Plumbing and the team behind it | Smith", canonical: `${origin}/about/`, links: ["/"] }).replace("</head>", `${extraHead}</head>`),
      ...(k.header ? { headers: { "X-Robots-Tag": k.header } } : {}),
    },
  };
}

async function check(k: Knobs): Promise<CrawlResult> {
  const s: Running = await serve((origin) => site(origin, k));
  try {
    return await audit({ url: s.origin + "/", max: 20 });
  } finally {
    await s.close();
  }
}

const conflicts = (r: CrawlResult) => r.findings.filter((f) => f.id === "robots.noindex-conflict");

describe("robots.noindex-conflict", () => {
  it("fires when the meta tag says index and the header says noindex, high because the sitemap lists the page", async () => {
    const r = await check({ meta: "index, follow", header: "noindex" });
    const f = conflicts(r);
    expect(f).toHaveLength(1);
    expect(f[0].url).toMatch(/\/about\/$/);
    expect(f[0].severity).toBe("high");
    expect(f[0].evidence).toContain('robots meta tag says "index, follow"');
    expect(f[0].evidence).toContain('X-Robots-Tag header says "noindex"');
    expect(f[0].fix.recipe).toContain("remove noindex from the X-Robots-Tag header");
    // Says which signal wins, not only that they disagree (asked on r/TechSEO).
    expect(f[0].evidence).toContain("The X-Robots-Tag header wins, because Google follows the stricter signal");
    expect(f[0].data?.winner).toEqual({ signals: ["X-Robots-Tag header"], effect: "noindex" });
    expect(f[0].fix.safe).toBe(false);
  });

  it("is medium when the page is not in the sitemap", async () => {
    const r = await check({ meta: "index", header: "noindex", aboutNotInSitemap: true });
    expect(conflicts(r)[0].severity).toBe("medium");
  });

  it("catches a googlebot meta tag that overrides an index robots tag", async () => {
    const r = await check({ meta: "all", googlebot: "noindex" });
    expect(conflicts(r)).toHaveLength(1);
    expect(conflicts(r)[0].data?.blocking).toEqual(["googlebot meta tag"]);
  });

  it("stays quiet when the signals agree, or when only one says anything", async () => {
    for (const k of [{ meta: "noindex", header: "noindex" }, { header: "noindex" }, { meta: "index, follow" }, { meta: "noarchive", header: "noindex" }, {}]) {
      expect(conflicts(await check(k)), JSON.stringify(k)).toHaveLength(0);
    }
  });

  it("flags Noindex lines in robots.txt, which Google ignores", async () => {
    const r = await check({ robotsExtra: "Noindex: /private/\nnoindex: /drafts/\n" });
    const f = conflicts(r);
    expect(f).toHaveLength(1);
    expect(f[0].url).toMatch(/\/robots\.txt$/);
    expect(f[0].severity).toBe("high");
    expect(f[0].evidence).toContain("2 Noindex lines");
    expect(f[0].evidence).toContain("September 2019");
  });

  it("noindex now also comes from the googlebot meta tag and from none in the header", () => {
    const p = (o: Partial<PageData>) => ({ robotsMeta: null, xRobotsTag: null, ...o }) as PageData;
    expect(hasNoindex(p({ googlebotMeta: "noindex" }))).toBe(true);
    expect(hasNoindex(p({ xRobotsTag: "none" }))).toBe(true);
    expect(hasNoindex(p({ robotsMeta: "index, follow" }))).toBe(false);
  });
});

describe("findings grouped by cause", () => {
  it("puts every check in one of the four groups, with indexing blockers where you would expect them", () => {
    for (const c of allChecks) expect(CAUSES).toContain(causeOf(c.id));
    expect(causeOf("robots.noindex-conflict")).toBe("blocks");
    expect(causeOf("links.broken-internal")).toBe("blocks");
    expect(causeOf("canonical.mismatch")).toBe("signals");
    expect(causeOf("hreflang.no-self")).toBe("signals");
    expect(causeOf("title.missing")).toBe("appearance");
    expect(causeOf("images.dimensions-missing")).toBe("polish");
    // A check added later falls back by prefix.
    expect(causeOf("canonical.something-new")).toBe("signals");
    expect(causeOf("schema.product-incomplete")).toBe("appearance");
  });

  it("leads the report with a By cause section, blockers first", async () => {
    const r = await check({ meta: "index", header: "noindex" });
    const md = renderReport(r);
    const at = md.indexOf("## By cause");
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(md.indexOf("## Ship today"));
    expect(md).toContain("### 1. Stops pages being found or indexed");
    expect(md.indexOf("robots.noindex-conflict", at)).toBeLessThan(md.indexOf("## Ship today"));
    expect(md).toContain("Add a Search Console export with `--gsc`");
    expect(causeCounts(r.findings).blocks).toBeGreaterThanOrEqual(1);
  });

  it("ships the cause of every check to the web checker", () => {
    const a = fixGuidesAsset();
    for (const c of allChecks) expect(a.causes[c.id], c.id).toBe(causeOf(c.id));
    expect(Object.keys(a.causeLabels)).toEqual(CAUSES);
  });
});

describe("impact ranking with Search Console", () => {
  const gscFor = (origin: string, stats: Record<string, [number, number]>): GscData => ({
    source: "file",
    range: null,
    totals: { clicks: 1000, impressions: 50000, ctr: 0.02, position: 9 },
    topPages: [],
    strikingDistance: [],
    topQueries: [],
    pagesWithTraffic: Object.keys(stats).length,
    pageStats: Object.fromEntries(Object.entries(stats).map(([p, [c, i]]) => [`${origin}${p}`.replace(/\/$/, ""), { clicks: c, impressions: i }])),
  });

  it("sums the clicks of the pages a check touches, and gives site-level findings the whole site's traffic", async () => {
    const r = await check({ meta: "index", header: "noindex", robotsExtra: "Noindex: /x/\n" });
    const g = gscFor(r.context.origin, { "/about/": [40, 900], "/": [300, 7000] });
    const [page, robots] = conflicts(r).sort((a, b) => a.url.localeCompare(b.url));
    expect(impactOf([page], r.context, g)).toEqual({ clicks: 40, impressions: 900, wholeSite: false, untapped: 0 });
    expect(impactOf([robots], r.context, g)).toEqual({ clicks: 1000, impressions: 50000, wholeSite: true, untapped: 0 });
    expect(impactOf([page], r.context, null)).toBeNull();
  });

  it("orders checks inside a group by traffic and shows it in the report", async () => {
    const r = await check({ meta: "index", header: "noindex" });
    // Two appearance findings of equal severity on different pages: the one on the busier page must come first.
    const origin = r.context.origin;
    const mk = (id: string, url: string) => ({ id, severity: "low" as const, url, evidence: "x", fix: { kind: "content", recipe: "x", safe: false }, verify: "x" });
    r.findings.push(mk("title.generic", `${origin}/about/`), mk("h1.missing", `${origin}/`));
    r.deep = { budgetUsd: 0, providers: [], data: { gsc: gscFor(origin, { "/about/": [5, 100], "/": [300, 7000] }) } } as unknown as CrawlResult["deep"];
    const md = renderReport(r);
    const section = md.slice(md.indexOf("### "), md.indexOf("## Ship today"));
    expect(section).toContain("Search traffic on affected pages");
    expect(section.indexOf("h1.missing")).toBeLessThan(section.indexOf("title.generic"));
    expect(section).toContain("protect: 300 clicks, 7000 impressions");
  });

  it("calls out untapped pages: a blocker on a page with no clicks is potential to unlock, not a page to ignore", async () => {
    const r = await check({ meta: "index", header: "noindex" });
    const g = gscFor(r.context.origin, { "/": [300, 7000] });
    const f = conflicts(r);
    expect(impactOf(f, r.context, g)).toEqual({ clicks: 0, impressions: 0, wholeSite: false, untapped: 1 });
    r.deep = { budgetUsd: 0, providers: [], data: { gsc: g } } as unknown as CrawlResult["deep"];
    const md = renderReport(r);
    expect(md).toContain("untapped: no search traffic yet on 1 page");
    expect(md).toContain("**Untapped potential.** `robots.noindex-conflict` (1 page), `robots.noindex-in-sitemap` (1 page) sit on pages that earn no clicks");
  });
});

describe("round three (20 December, evening)", () => {
  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

  it("fix PRs carry a live-URL check: URL tested, before, change, expected after, one command on the public URL", () => {
    const t = read("skills/shipseo/references/pr-template.md");
    expect(t).toContain("## Live check after deploy");
    expect(t).toContain("| URL tested | Before (crawler saw) | Change | After (should see) | One check on the live site |");
    expect(t).toMatch(/curl -s https:\/\/<site>/);
    expect(t).not.toMatch(/curl -s http:\/\/localhost/);
    expect(read("skills/shipseo-verify/SKILL.md")).toContain("Local proof is not shipped proof");
  });

  it("the fix skill finds per-page metadata in Next.js and Nuxt instead of patching the layout", () => {
    const f = read("skills/shipseo/references/frameworks.md");
    expect(f).toContain("## When metadata is spread across pages and components");
    for (const api of ["generateMetadata", "useSeoMeta", "useHead", "app.head", "titleTemplate"]) expect(f, api).toContain(api);
    expect(f).toContain("## Nuxt 3 and 4");
    expect(f).toContain("Never add a second, competing tag in the layout");
    expect(read("skills/shipseo-fix/SKILL.md")).toContain("spread across pages");
  });
});
