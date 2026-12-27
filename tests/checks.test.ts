import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allChecks, audit, renderReport, type CrawlResult } from "../src/index.js";
import { sitePrefixes } from "../src/crawler.js";
import { badSite, goodSite } from "./fixtures/sites.js";
import { page, serve, type Running } from "./helpers/server.js";

const EXPECTED_ON_BAD = [
  "http.not-200",
  "http.redirect-chain",
  "title.missing",
  "title.duplicate",
  "title.length",
  "title.generic",
  "meta.description.missing",
  "meta.description.duplicate",
  "meta.description.length",
  "h1.missing",
  "h1.multiple",
  "canonical.missing",
  "canonical.relative",
  "canonical.mismatch",
  "robots.noindex-in-sitemap",
  "robots.blocked-in-sitemap",
  "robots.no-sitemap-directive",
  "sitemap.orphan",
  "links.broken-internal",
  "schema.invalid-json",
  "schema.missing-context",
  "schema.home-missing-org",
  "og.missing",
  "html.lang-missing",
  "html.viewport-missing",
  "html.thin-server-html",
  "images.alt-missing",
  "ai.bots-blocked",
  "ai.llms-txt-missing",
  "ai.training-bots-blocked",
  "ai.pages-blocked-for-ai",
  "ai.snippet-blocked",
  "ai.content-unstructured",
  "schema.article-incomplete",
  "sitemap.no-lastmod",
  "links.redirected-internal",
  "og.image-unreachable",
  "images.dimensions-missing",
  "hreflang.invalid-code",
  "hreflang.no-self",
  "hreflang.not-reciprocal",
  "hreflang.target-not-200",
  "schema.product-incomplete",
  "schema.localbusiness-incomplete",
  "schema.service-incomplete",
  "schema.offer-unmarked",
  "schema.page-missing",
];

const COVERED_ELSEWHERE = [
  "sitemap.lastmod-format", // tests/everyone.test.ts
  "sitemap.curly-quotes", // tests/everyone.test.ts
  "robots.noindex-conflict", // tests/feedback.test.ts
  "robots.site-blocked", // tests/smallbiz.test.ts
  "local.phone-not-tappable", // tests/smallbiz.test.ts
  "local.contact-details-missing", // tests/smallbiz.test.ts
  "local.free-subdomain", // tests/smallbiz.test.ts
  "content.leftover-template", // tests/smallbiz.test.ts
  "local.nap-mismatch", // tests/smallbiz.test.ts
  "sitemap.missing",
  "sitemap.invalid",
  "http.mixed-host",
  "http.origin-redirect",
  "robots.sitemap-404",
  "ai.bots-blocked-at-edge",
  "ai.llms-txt-thin",
  "schema.org-no-sameas",
];

describe("bad fixture", () => {
  let site: Running;
  let result: CrawlResult;

  beforeAll(async () => {
    site = await serve(badSite);
    result = await audit({ url: site.origin + "/", max: 50 });
  }, 30000);
  afterAll(() => site.close());

  for (const id of EXPECTED_ON_BAD) {
    it(`fires ${id}`, () => {
      expect(result.findings.map((f) => f.id)).toContain(id);
    });
  }

  it("says what a product, service and shop are missing, and which pages sell without markup", () => {
    const one = (id: string, path: string) => result.findings.find((f) => f.id === id && f.url.endsWith(path));
    const product = one("schema.product-incomplete", "/shop/widget/");
    expect(product?.severity).toBe("medium");
    expect(product?.data?.missing).toEqual(["offers.price", "offers.availability", "image"]);
    expect(one("schema.service-incomplete", "/services/repair/")?.data?.missing).toEqual(["description", "provider", "areaServed"]);
    expect(one("schema.localbusiness-incomplete", "/visit/")?.severity).toBe("medium");
    expect(result.findings.filter((f) => f.id === "schema.offer-unmarked").map((f) => new URL(f.url).pathname)).toEqual(["/buy/"]);
  });

  it("does not throw inside any check", () => {
    expect(result.findings.some((f) => f.id === "shipseo.check-error")).toBe(false);
  });

  it("attaches evidence, a recipe and a verify step to every finding", () => {
    for (const f of result.findings) {
      expect(f.evidence.length).toBeGreaterThan(10);
      expect(f.fix.recipe.length).toBeGreaterThan(10);
      expect(f.verify.length).toBeGreaterThan(5);
      expect(["critical", "high", "medium", "low"]).toContain(f.severity);
      expect(typeof f.fix.safe).toBe("boolean");
    }
  });

  it("marks the sitemap 404 as critical", () => {
    const f = result.findings.find((f) => f.id === "http.not-200" && f.url.endsWith("/missing/"));
    expect(f?.severity).toBe("critical");
  });

  it("records the full redirect chain", () => {
    const f = result.findings.find((f) => f.id === "http.redirect-chain");
    expect(f?.data?.chain).toHaveLength(3);
  });

  it("names the duplicate partner", () => {
    const f = result.findings.find((f) => f.id === "title.duplicate" && f.url.endsWith("/dup-a/"));
    expect((f?.data?.sharedWith as string[])[0]).toContain("/dup-b/");
  });

  it("lists the blocked bots", () => {
    const f = result.findings.find((f) => f.id === "ai.bots-blocked");
    expect(f?.data?.blocked).toEqual(["PerplexityBot"]);
    const t = result.findings.find((f) => f.id === "ai.training-bots-blocked");
    expect(t?.data?.blocked).toEqual(["GPTBot"]);
  });

  it("names the pages a named AI agent group blocks by accident", () => {
    const f = result.findings.find((f) => f.id === "ai.pages-blocked-for-ai");
    expect(Object.keys(f?.data?.byBot as object)).toEqual(["OAI-SearchBot"]);
    expect((f?.data?.byBot as Record<string, string[]>)["OAI-SearchBot"][0]).toContain("/dup-a/");
  });

  it("skips noindex pages for title, description and thin-content checks", () => {
    const noindexUrl = (f: { url: string }) => f.url.endsWith("/noindex/");
    for (const id of ["title.length", "html.thin-server-html", "meta.description.length", "og.missing"]) {
      expect(result.findings.filter((f) => f.id === id && noindexUrl(f)), id).toHaveLength(0);
    }
  });

  it("flags noindex on structural findings instead of dropping them", () => {
    const f = result.findings.find((f) => f.id === "h1.missing" && f.url.endsWith("/noindex/"));
    expect(f?.noindex).toBe(true);
    const home = result.findings.find((f) => f.id === "h1.missing" && f.url === site.origin + "/");
    expect(home?.noindex).toBeUndefined();
  });

  it("does not call pagination an orphan", () => {
    expect(result.findings.some((f) => f.id === "sitemap.orphan" && f.url.includes("/news/page/2/"))).toBe(false);
    expect(result.findings.some((f) => f.id === "sitemap.orphan" && f.url.endsWith("/orphan/"))).toBe(true);
  });

  it("explains broken links: tracking suffix and wrong path get a replacement", () => {
    const f = result.findings.find((f) => f.id === "links.broken-internal" && f.url === site.origin + "/");
    const broken = f?.data?.broken as { url: string; cause?: string; suggest?: string }[];
    const track = broken.find((b) => b.url.endsWith("/orphan/@TrackLink"));
    expect(track?.cause).toBe("tracking-suffix");
    expect(track?.suggest).toBe(site.origin + "/orphan/");
    const wrong = broken.find((b) => b.url.endsWith("/article/orphan/"));
    expect(wrong?.cause).toBe("wrong-path");
    expect(wrong?.suggest).toBe(site.origin + "/orphan/");
    const deleted = broken.find((b) => b.url.endsWith("/broken/"));
    expect(deleted?.cause).toBe("deleted");
    expect(deleted?.suggest).toBeUndefined();
    expect(f?.data?.fixable).toBe(2);
  });

  it("reports internal links that go through a redirect with the final URL", () => {
    const f = result.findings.find((f) => f.id === "links.redirected-internal" && f.url === site.origin + "/");
    const r = f?.data?.redirected as { url: string; finalUrl: string }[];
    expect(r[0].url).toBe(site.origin + "/chain/");
    expect(r[0].finalUrl).toBe(site.origin + "/chain-final/");
  });

  it("records crawl metadata", () => {
    expect(result.context.crawl.mode).toBe("discover");
    expect(result.context.crawl.hitMax).toBe(false);
    expect(result.context.crawl.linkTargetsChecked).toBe(result.context.crawl.linkTargets);
    expect(result.context.uaProbe.default).toBe(200);
    expect(result.context.uaProbe.GPTBot).toBe(200);
    expect(result.summary.partial).toBeUndefined();
  });

  it("hreflang: invalid code, missing self, non-reciprocal and dead target each point at the right page", () => {
    const by = (id: string) => result.findings.filter((f) => f.id === id).map((f) => f.url.replace(site.origin, ""));
    expect(by("hreflang.invalid-code")).toEqual(["/en/"]);
    expect(by("hreflang.no-self")).toEqual(["/es/"]);
    expect(by("hreflang.not-reciprocal")).toContain("/en/");
    expect(by("hreflang.target-not-200")).toContain("/en/"); // /de/ does not exist
  });

  it("sorts critical first", () => {
    expect(result.findings[0].severity).toBe("critical");
  });

  it("every registered check has a fixture", () => {
    const covered = new Set([...EXPECTED_ON_BAD, ...COVERED_ELSEWHERE]);
    for (const c of allChecks) expect(covered.has(c.id), `${c.id} has no fixture`).toBe(true);
  });
});

describe("good fixture", () => {
  let site: Running;
  let result: CrawlResult;

  beforeAll(async () => {
    site = await serve(goodSite);
    result = await audit({ url: site.origin + "/", max: 50 });
  }, 30000);
  afterAll(() => site.close());

  it("lists checks with nothing to look at apart from the ones that passed", () => {
    const md = renderReport(result);
    const passed = md.slice(md.indexOf("## Passed"), md.indexOf("## Counts"));
    const idle = passed.slice(passed.indexOf("Nothing to check"));
    expect(idle).toContain("Services say what, by whom and where");
    expect(idle).toContain("Local businesses carry name, address, phone and opening hours");
    expect(idle).not.toContain("Products carry");
  });

  it("produces no findings", () => {
    expect(result.findings.map((f) => `${f.id} ${f.url}: ${f.evidence}`)).toEqual([]);
  });

  it("crawled every sitemap URL", () => {
    expect(result.summary.pages).toBe(6);
  });
});

describe("edge cases", () => {
  it("sitemap.missing when there is no sitemap, and no orphan noise", async () => {
    const s = await serve({
      "/robots.txt": { body: "User-agent: *\nAllow: /\n" },
      "/": { body: "<html lang='en'><head><title>Only page, nothing else here</title></head><body><h1>x</h1></body></html>" },
    });
    try {
      const ids = (await audit({ url: s.origin + "/", max: 5 })).findings.map((f) => f.id);
      expect(ids).toContain("sitemap.missing");
      expect(ids).not.toContain("sitemap.orphan");
    } finally {
      await s.close();
    }
  });

  it("sitemap.invalid for a sitemap that is not XML", async () => {
    const s = await serve({
      "/robots.txt": { body: "User-agent: *\n" },
      "/sitemap.xml": { body: "this is not xml" },
      "/": { body: "<html><head><title>Only page, nothing else here</title></head><body></body></html>" },
    });
    try {
      expect((await audit({ url: s.origin + "/", max: 5 })).findings.map((f) => f.id)).toContain("sitemap.invalid");
    } finally {
      await s.close();
    }
  });

  it("http.mixed-host when internal links use another scheme", async () => {
    const s = await serve((origin) => ({
      "/": { body: `<html><head><title>Mixed host page for testing</title></head><body><a href="${origin.replace("http://", "https://")}/x">x</a></body></html>` },
    }));
    try {
      expect((await audit({ url: s.origin + "/", max: 5, timeoutMs: 1500 })).findings.map((f) => f.id)).toContain("http.mixed-host");
    } finally {
      await s.close();
    }
  }, 15000);

  it("ignores Cloudflare cdn-cgi links", async () => {
    const s = await serve({
      "/": { body: `<html><head><title>Page linking to cdn-cgi stuff</title></head><body><a href="/cdn-cgi/l/email-protection">mail</a></body></html>` },
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 5 });
      expect(r.findings.map((f) => f.id)).not.toContain("links.broken-internal");
    } finally {
      await s.close();
    }
  });

  it("robots.sitemap-404 when robots.txt declares a sitemap that does not exist", async () => {
    const s = await serve((origin) => ({
      "/robots.txt": { body: `User-agent: *\nSitemap: ${origin}/nope.xml\nSitemap: ${origin}/sitemap.xml\n` },
      "/sitemap.xml": { body: `<urlset><url><loc>${origin}/</loc><lastmod>2026-01-01</lastmod></url></urlset>` },
      "/": { body: "<html lang='en'><head><title>Only page, nothing else here</title></head><body><h1>x</h1></body></html>" },
    }));
    try {
      const r = await audit({ url: s.origin + "/", max: 5 });
      const f = r.findings.find((f) => f.id === "robots.sitemap-404");
      expect(f?.data?.sitemap).toBe(s.origin + "/nope.xml");
      expect(r.context.sitemap.source).toBe(s.origin + "/sitemap.xml");
    } finally {
      await s.close();
    }
  });

  it("ai.llms-txt-thin when llms.txt has no H1 or links", async () => {
    const s = await serve({
      "/llms.txt": { body: "hello there\n" },
      "/": { body: "<html lang='en'><head><title>Only page, nothing else here</title></head><body><h1>x</h1></body></html>" },
    });
    try {
      const ids = (await audit({ url: s.origin + "/", max: 5 })).findings.map((f) => f.id);
      expect(ids).toContain("ai.llms-txt-thin");
      expect(ids).not.toContain("ai.llms-txt-missing");
    } finally {
      await s.close();
    }
  });

  it("finds the sitemap and llms.txt of a site hosted in a subfolder", async () => {
    const s = await serve((origin) => ({
      "/proj/sitemap.xml": { body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/proj/</loc></url></urlset>`, headers: { "content-type": "application/xml" } },
      "/proj/llms.txt": { body: `# Proj\n\n## Docs\n- [Home](${origin}/proj/): start\n` },
      "/proj/": { body: `<html lang='en'><head><title>Project site in a subfolder</title><link rel="canonical" href="${origin}/proj/"></head><body><h1>x</h1></body></html>` },
    }));
    try {
      const r = await audit({ url: s.origin + "/proj/", max: 5 });
      const ids = r.findings.map((f) => f.id);
      expect(ids).not.toContain("sitemap.missing");
      expect(ids).not.toContain("ai.llms-txt-missing");
      expect(r.context.sitemap.source).toBe(s.origin + "/proj/sitemap.xml");
      expect(r.context.llmsTxt.url).toBe(s.origin + "/proj/llms.txt");
    } finally {
      await s.close();
    }
  });

  it("sitePrefixes lists the folders above the start URL", () => {
    expect(sitePrefixes(new URL("https://a.test/"))).toEqual([]);
    expect(sitePrefixes(new URL("https://a.test/page.html"))).toEqual([]);
    expect(sitePrefixes(new URL("https://a.test/shipseo/"))).toEqual(["/shipseo/"]);
    expect(sitePrefixes(new URL("https://a.test/shipseo/guide/x.html"))).toEqual(["/shipseo/", "/shipseo/guide/"]);
  });

  it("ai.bots-blocked counts AI agents that inherit Disallow: / from the * group", async () => {
    const s = await serve({
      "/robots.txt": { body: "User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nAllow: /\n\nUser-agent: Claude-SearchBot\nAllow: /\n" },
      "/": { body: page({ title: "Only Google may crawl this test page" }) },
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 5 });
      const blocked = r.findings.find((f) => f.id === "ai.bots-blocked")?.data?.blocked as string[];
      expect(blocked).toContain("OAI-SearchBot");
      expect(blocked).toContain("bingbot");
      expect(blocked).not.toContain("Claude-SearchBot");
    } finally {
      await s.close();
    }
  });

  it("schema.org-no-sameas when the home Organization lists no other profiles", async () => {
    const s = await serve({
      "/robots.txt": { body: "User-agent: *\nAllow: /\n" },
      "/": { body: page({ title: "Organisation without sameAs, test page", jsonLd: ['{"@context":"https://schema.org","@type":"Organization","name":"X","url":"https://x.test"}'] }) },
    });
    try {
      const ids = (await audit({ url: s.origin + "/", max: 5 })).findings.map((f) => f.id);
      expect(ids).toContain("schema.org-no-sameas");
    } finally {
      await s.close();
    }
  });

  it("ai.snippet-blocked reads the googlebot meta tag and the X-Robots-Tag header", async () => {
    const s = await serve((o) => ({
      "/robots.txt": { body: "User-agent: *\nAllow: /\n" },
      "/": { body: page({ title: "Home page with a googlebot nosnippet", canonical: `${o}/`, links: ["/b/"] }).replace("<head>", '<head><meta name="googlebot" content="nosnippet">') },
      "/b/": { headers: { "x-robots-tag": "max-snippet:0" }, body: page({ title: "Second page with a header snippet block", canonical: `${o}/b/` }) },
    }));
    try {
      const f = (await audit({ url: s.origin + "/", max: 5 })).findings.filter((f) => f.id === "ai.snippet-blocked");
      expect(f.map((x) => x.data?.directive).sort()).toEqual(["max-snippet:0", "nosnippet"]);
      expect(f.find((x) => x.data?.directive === "nosnippet")?.severity).toBe("high");
    } finally {
      await s.close();
    }
  });

  it("ai.bots-blocked-at-edge when the server 403s AI user agents but robots.txt allows them", async () => {
    const { createServer } = await import("node:http");
    const server = createServer((req, res) => {
      const ua = req.headers["user-agent"] ?? "";
      if (/GPTBot|ClaudeBot/.test(ua)) {
        res.writeHead(403);
        res.end();
        return;
      }
      res.writeHead(200, { "content-type": req.url === "/robots.txt" ? "text/plain" : "text/html" });
      res.end(req.url === "/robots.txt" ? "User-agent: *\nAllow: /\n" : "<html lang='en'><head><title>Edge blocked page for testing</title></head><body><h1>x</h1></body></html>");
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
    const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    try {
      const r = await audit({ url: origin + "/", max: 5 });
      const f = r.findings.find((f) => f.id === "ai.bots-blocked-at-edge");
      expect((f?.data?.blocked as { name: string }[]).map((b) => b.name).sort()).toEqual(["ClaudeBot", "GPTBot"]);
      expect(r.findings.some((f) => f.id === "ai.bots-blocked")).toBe(false);
    } finally {
      await new Promise<void>((r) => server.close(() => r()));
    }
  });

  it("treats a page whose canonical names another crawled page as a copy, not a duplicate", async () => {
    const d = (s: string) => `${s} description, long enough to pass the length check for this test.`;
    const s = await serve((o) => ({
      "/robots.txt": { body: "User-agent: *\nAllow: /\n" },
      "/": { body: page({ title: "Home page of the copy test site", description: d("Home"), canonical: `${o}/`, links: ["/a/", "/a/?utm_source=newsletter&utm_medium=email", "/loop-a/", "/loop-b/"] }) },
      "/a/": { body: page({ title: "Article A with a title of its own", description: d("Article A"), canonical: `${o}/a/` }) },
      "/loop-a/": { body: page({ title: "One title on two looping pages", description: d("Loop"), canonical: `${o}/loop-b/` }) },
      "/loop-b/": { body: page({ title: "One title on two looping pages", description: d("Loop"), canonical: `${o}/loop-a/` }) },
    }));
    try {
      const f = (await audit({ url: s.origin + "/", max: 10 })).findings;
      const dup = (id: string) => f.filter((x) => x.id === id).map((x) => new URL(x.url).pathname + new URL(x.url).search).sort();
      // the ?utm_ copy canonicals to /a/, which is crawled and self-canonical: Google indexes /a/ only
      expect(dup("title.duplicate")).toEqual(["/loop-a/", "/loop-b/"]);
      expect(dup("meta.description.duplicate")).toEqual(["/loop-a/", "/loop-b/"]);
    } finally {
      await s.close();
    }
  });

  it("http.origin-redirect from a synthetic context", async () => {
    const { httpChecks } = await import("../src/checks/http.js");
    const check = httpChecks.find((c) => c.id === "http.origin-redirect")!;
    const base = {
      origin: "https://example.com",
      fetchOrigin: "https://example.com",
      startedAt: "",
      robots: { found: false, status: 404, raw: "", groups: [], sitemaps: [] },
      sitemap: { found: false, urlsTried: [], statuses: {}, source: null, valid: false, urls: [], urlCount: 0, lastmodCount: 0 },
      llmsTxt: { found: false, status: 404, startsWithH1: false, linkCount: 0, bytes: 0 },
      pages: [],
      linkStatus: {},
      linkFinal: {},
      uaProbe: {},
      crawl: { mode: "discover" as const, max: 1, hitMax: false, queuedNotCrawled: 0, sitemapTotal: 0, sitemapSampled: 0, linkTargets: 0, linkTargetsChecked: 0 },
    };
    const ok = check.run({ ...base, originVariants: [{ url: "http://example.com/", status: 200, hops: 1, finalUrl: "https://example.com/" }] });
    expect(ok).toEqual([]);
    const bad = check.run({
      ...base,
      originVariants: [
        { url: "http://www.example.com/", status: 200, hops: 2, finalUrl: "https://example.com/" },
        { url: "https://www.example.com/", status: 200, hops: 0, finalUrl: "https://www.example.com/" },
        { url: "http://example.com/", status: 0, hops: 0, finalUrl: "http://example.com/", error: "ECONNREFUSED" },
      ],
    });
    expect(bad.map((f) => f.evidence)).toEqual([
      "http://www.example.com/ takes 2 hops to reach https://example.com/",
      "https://www.example.com/ lands on https://www.example.com/ (200) instead of https://example.com/",
      "http://example.com/ does not respond (ECONNREFUSED)",
    ]);
    expect(bad[2].severity).toBe("high");
    expect(bad[0].severity).toBe("low");
    expect(bad[0].fix.safe).toBe(false);
  });

  it("throws OriginUnreachableError instead of writing a clean report for a dead origin", async () => {
    const { OriginUnreachableError } = await import("../src/index.js");
    await expect(audit({ url: "http://127.0.0.1:1/", max: 1, timeoutMs: 2000 })).rejects.toBeInstanceOf(OriginUnreachableError);
  }, 15000);

  it("reports a partial crawl when --max is hit", async () => {
    const s = await serve((origin) => {
      const site: Record<string, { body: string }> = {
        "/sitemap.xml": { body: `<urlset>${Array.from({ length: 12 }, (_, i) => `<url><loc>${origin}/p${i}/</loc><lastmod>2026-01-01</lastmod></url>`).join("")}</urlset>` },
      };
      for (let i = 0; i < 12; i++) site[`/p${i}/`] = { body: `<html lang='en'><head><title>Page number ${i} of the sampling fixture</title></head><body><h1>p${i}</h1></body></html>` };
      site["/"] = site["/p0/"];
      return site;
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 5 });
      expect(r.context.pages.length).toBe(5);
      expect(r.context.crawl.sitemapSampled).toBe(5);
      expect(r.context.crawl.sitemapTotal).toBe(12);
      expect(r.summary.partial).toMatch(/sampled 5 of 12 sitemap URLs/);
    } finally {
      await s.close();
    }
  });

  it("robots.blocked-in-sitemap is one finding per rule, not per URL", async () => {
    const s = await serve((origin) => ({
      "/robots.txt": { body: "User-agent: *\nDisallow: /offers/\nDisallow: /private\n" },
      "/sitemap.xml": {
        body: `<urlset>${[...Array.from({ length: 40 }, (_, i) => `/offers/o${i}`), "/private-a", "/", "/ok/"].map((u) => `<url><loc>${origin}${u}</loc><lastmod>2026-01-01</lastmod></url>`).join("")}</urlset>`,
      },
      "/": { body: "<html lang='en'><head><title>Robots aggregation fixture home</title></head><body><h1>x</h1></body></html>" },
    }));
    try {
      const r = await audit({ url: s.origin + "/", max: 3 });
      const fs = r.findings.filter((f) => f.id === "robots.blocked-in-sitemap");
      expect(fs.map((f) => [f.data?.rule, f.data?.count]).sort()).toEqual([["/offers/", 40], ["/private", 1]]);
    } finally {
      await s.close();
    }
  });

  it("thin-server-html only claims client rendering for a heavy, nearly empty page", async () => {
    const pad = "<div>" + "<span class='x'></span>".repeat(6000) + "</div>";
    const s = await serve({
      "/": { body: `<html lang='en'><head><title>Client rendered app shell for testing</title></head><body><div id="root"></div>${pad}<p>Loading app</p></body></html>` },
    });
    try {
      const f = (await audit({ url: s.origin + "/", max: 1 })).findings.find((f) => f.id === "html.thin-server-html");
      expect(f?.severity).toBe("medium");
      expect(f?.data?.clientRendered).toBe(true);
    } finally {
      await s.close();
    }
  });

  it("--profile news allows headline-length titles", async () => {
    const long = "A deliberately long news headline that runs to ninety characters to exercise the profile";
    const s = await serve((origin) => ({
      "/": { body: `<html lang='en'><head><title>${long}</title><meta name="description" content="A description that is long enough to satisfy the length check for this fixture page."><link rel="canonical" href="${origin}/"></head><body><h1>x</h1></body></html>` },
    }));
    try {
      const def = await audit({ url: s.origin + "/", max: 1 });
      expect(def.findings.some((f) => f.id === "title.length")).toBe(true);
      const news = await audit({ url: s.origin + "/", max: 1, profile: "news" });
      expect(news.findings.some((f) => f.id === "title.length")).toBe(false);
      expect(news.context.profile).toBe("news");
    } finally {
      await s.close();
    }
  });
});
