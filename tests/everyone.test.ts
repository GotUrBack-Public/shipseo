import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allChecks, audit, detectPlatform, detectSeoPlugin, fixGuidesAsset, plainFixes, plainGuide, renderPlainFixes, PLATFORMS } from "../src/index.js";
import { W3C_DATETIME } from "../src/crawler.js";
import { toWebReport } from "../web/server.js";
import type { CrawlResult } from "../src/index.js";
import { page, serve, type Running, type Site } from "./helpers/server.js";

/** A small, healthy site with knobs for the checks under test. */
function site(origin: string, o: { lastmod?: string; sitemapXml?: string; canonical?: boolean; queryLink?: boolean; extraHtml?: string } = {}): Site {
  const urls = ["/", "/about/"];
  const lastmod = o.lastmod ?? "2026-10-01";
  const body = (title: string, path: string, links: string[]) =>
    page({ title, canonical: o.canonical === false ? null : `${origin}${path}`, links }).replace("</head>", `${o.extraHtml ?? ""}</head>`);
  return {
    "/robots.txt": { body: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n` },
    "/sitemap.xml": {
      body:
        o.sitemapXml ??
        `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${origin}${u}</loc><lastmod>${lastmod}</lastmod></url>`).join("")}</urlset>`,
    },
    "/": { body: body("Home of a plumbing business in Leeds | Smith Plumbing", "/", ["/about/", ...(o.queryLink ? ["/about/?ref=home"] : [])]) },
    "/about/": { body: body("About Smith Plumbing, a family firm in Leeds | Smith", "/about/", ["/"]) },
  };
}

async function check(o: Parameters<typeof site>[1]): Promise<CrawlResult> {
  const s: Running = await serve((origin) => site(origin, o));
  try {
    return await audit({ url: s.origin + "/", max: 20 });
  } finally {
    await s.close();
  }
}

const ids = (r: CrawlResult) => r.findings.map((f) => f.id);

describe("sitemap lastmod format", () => {
  it("accepts every W3C Datetime form and rejects a time without a time zone", () => {
    for (const ok of ["2026", "2026-12", "2026-12-20", "2026-12-20T09:30Z", "2026-12-20T09:30:00+00:00", "2026-12-20T09:30:00.123-05:00"]) expect(W3C_DATETIME.test(ok), ok).toBe(true);
    for (const bad of ["2026-12-20T09:30:00", "2026-12-20 09:30", "20/12/2026", "2026-13-01", "Dec 20 2026", "2026-12-20T25:00Z"]) expect(W3C_DATETIME.test(bad), bad).toBe(false);
  });

  it("fires on a time with no time zone and not on a plain date", async () => {
    const bad = await check({ lastmod: "2026-12-01T10:00:00" });
    const f = bad.findings.find((x) => x.id === "sitemap.lastmod-format");
    expect(f?.severity).toBe("low");
    expect(f?.evidence).toContain("2026-12-01T10:00:00");
    expect(ids(await check({}))).not.toContain("sitemap.lastmod-format");
  });
});

describe("sitemap curly quotes", () => {
  it("flags curly quotes in the markup as high", async () => {
    const r = await check({
      sitemapXml: `<?xml version=\u201C1.0\u201D?><urlset xmlns=\u201Chttp://www.sitemaps.org/schemas/sitemap/0.9\u201D><url><loc>http://x/</loc></url></urlset>`,
    });
    const f = r.findings.find((x) => x.id === "sitemap.curly-quotes");
    expect(f?.severity).toBe("high");
    expect(f?.fix.safe).toBe(true);
  });

  it("is quiet on a clean sitemap", async () => {
    expect(ids(await check({}))).not.toContain("sitemap.curly-quotes");
  });
});

describe("severity by context", () => {
  it("canonical.missing is low when there are no duplicate or parameter URLs", async () => {
    const r = await check({ canonical: false });
    const fs = r.findings.filter((f) => f.id === "canonical.missing");
    expect(fs.length).toBeGreaterThan(0);
    expect(fs.every((f) => f.severity === "low")).toBe(true);
  });

  it("canonical.missing stays medium when the site links to query-string URLs", async () => {
    const r = await check({ canonical: false, queryLink: true });
    const fs = r.findings.filter((f) => f.id === "canonical.missing");
    expect(fs.length).toBeGreaterThan(0);
    expect(fs.every((f) => f.severity === "medium")).toBe(true);
    expect(fs[0].evidence).toContain("query strings");
  });
});

describe("platform detection", () => {
  it("recognises the common builders from their fingerprints", () => {
    expect(detectPlatform('<img src="https://static.wixstatic.com/media/a.jpg">', "Wix.com Website Builder")).toBe("wix");
    expect(detectPlatform('<link href="https://static1.squarespace.com/static/x.css">', null)).toBe("squarespace");
    expect(detectPlatform('<script src="//cdn.shopify.com/s/files/x.js"></script>', null)).toBe("shopify");
    // A WordPress page builder writes its own generator tag; the wp-content path still gives it away.
    expect(detectPlatform('<link href="/wp-content/themes/x/style.css">', "Elementor 3.25")).toBe("wordpress");
    expect(detectPlatform('<html data-wf-page="abc">', null)).toBe("webflow");
    expect(detectPlatform("<html><body>hand made</body></html>", null)).toBeNull();
    // A page that only talks about these hosts in its text is not built on them.
    expect(detectPlatform("<p>WordPress keeps uploads in /wp-content/uploads/ and Wix serves images from static.wixstatic.com.</p>", null)).toBeNull();
    expect(detectSeoPlugin("<!-- This site is optimized with the Yoast SEO plugin v24 -->")).toBe("Yoast SEO");
  });

  it("reaches the web report, so the checker can show the right steps", async () => {
    const r = await check({ extraHtml: '<link rel="stylesheet" href="https://static1.squarespace.com/static/site.css">' });
    const web = toWebReport(r, "https://example.com/", { maxPages: 100, timeLimitMs: 45_000 });
    expect(web.platform).toBe("squarespace");
    expect(web.seoPlugin).toBeNull();
  });
});

describe("plain-English fixes", () => {
  const text = (v: unknown) => JSON.stringify(v);

  it("has a guide for every check, with steps for real platforms only", () => {
    const known = new Set(PLATFORMS.map((p) => p.id));
    for (const c of allChecks) {
      if (c.id === "shipseo.check-error") continue;
      const g = plainGuide(c.id);
      expect(g, `${c.id} has no plain guide in src/plain.ts`).toBeDefined();
      expect(g!.title.length).toBeGreaterThan(5);
      expect(g!.steps.length).toBeGreaterThan(0);
      for (const [p, s] of Object.entries(g!.platforms ?? {})) {
        expect(known.has(p as never), `${c.id}: unknown platform ${p}`).toBe(true);
        expect(s!.steps.length, `${c.id} on ${p}`).toBeGreaterThan(0);
      }
    }
  });

  it("writes British English with no em dashes and no jargon in the titles", () => {
    const all = text(fixGuidesAsset());
    expect(all).not.toMatch(/\u2014/);
    expect(all).not.toMatch(/\b(optimize|optimization|color|customize|organization)\b/i);
    for (const c of allChecks) {
      const g = plainGuide(c.id);
      if (g) expect(g.title, c.id).not.toMatch(/canonical|hreflang|schema|json|h1|og:|robots meta/i);
    }
  });

  it("gives platform steps and a message to send when only the platform can fix it", () => {
    const f = { id: "html.viewport-missing", severity: "high" as const, url: "https://shop.example/", evidence: "No viewport", fix: { kind: "html" as const, recipe: "Add a viewport meta tag", safe: true }, verify: "" };
    const [wix] = plainFixes([f], { platform: "wix", origin: "https://shop.example" });
    expect(wix.who).toBe("platform");
    expect(wix.steps.join(" ")).toContain("Wix support");
    expect(wix.message).toContain("shop.example");
    expect(wix.message).toContain("Add a viewport meta tag");
    const [general] = plainFixes([f], { platform: null, origin: "https://shop.example" });
    expect(general.who).toBe("developer");
  });

  it("names the WordPress SEO plugin in the steps when it was spotted", () => {
    const f = { id: "meta.description.missing", severity: "medium" as const, url: "https://a.example/", evidence: "", fix: { kind: "metadata" as const, recipe: "", safe: true }, verify: "" };
    const [x] = plainFixes([f], { platform: "wordpress", seoPlugin: "Rank Math", origin: "https://a.example" });
    expect(x.steps.join(" ")).toContain("Rank Math");
    expect(x.steps.join(" ")).not.toContain("{seoPlugin}");
  });

  it("renders a to-do list grouped by who can do it", async () => {
    const r = await check({ canonical: false, extraHtml: '<script src="https://cdn.shopify.com/s/x.js"></script>' });
    const md = renderPlainFixes(r);
    expect(md).toContain("built with **Shopify**");
    // Low, and only Shopify's theme can change it: it waits under "Can wait" rather than leading the list.
    expect(md).toContain("## Can wait");
    expect(md.slice(md.indexOf("## Can wait"))).toContain("- Pages do not say which address is the real one");
    const wp = renderPlainFixes(r, { platform: "wordpress" });
    expect(wp).toContain("### [ ] Pages do not say which address is the real one");
    expect(wp).toContain("Yoast SEO or Rank Math");
  });

  it("site/assets/fix-guides.json is up to date (run npm run build:guides)", () => {
    const committed = readFileSync(new URL("../site/assets/fix-guides.json", import.meta.url), "utf8");
    expect(JSON.parse(committed)).toEqual(JSON.parse(JSON.stringify(fixGuidesAsset())));
  });
});
