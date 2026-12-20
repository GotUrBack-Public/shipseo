import { describe, expect, it } from "vitest";
import { audit, diff, findingKey, normaliseKey, renderDiff, scopeOf, swapOrigin, type CrawlResult, type Finding } from "../src/index.js";
import { badSite, goodSite } from "./fixtures/sites.js";
import { serve } from "./helpers/server.js";

/** Bugs found by running the real fix/verify loop against a live site. Each one has a test here. */

describe("swapOrigin", () => {
  it("maps a local build on another port back to the live origin without keeping the port", () => {
    expect(swapOrigin("http://192.168.0.150:8477/x/", "http://192.168.0.150:8477", "https://futuretechnologyhq.com")).toBe("https://futuretechnologyhq.com/x/");
    expect(swapOrigin("https://futuretechnologyhq.com/x/", "https://futuretechnologyhq.com", "http://localhost:3100")).toBe("http://localhost:3100/x/");
  });

  it("compares hostnames, not host:port, and ignores www", () => {
    expect(swapOrigin("http://localhost:3000/a", "http://localhost:3100", "https://live.example")).toBe("https://live.example/a");
    expect(swapOrigin("https://www.live.example/a", "https://live.example", "http://localhost:3100")).toBe("http://localhost:3100/a");
    expect(swapOrigin("https://other.example/a", "https://live.example", "http://localhost:3100")).toBe("https://other.example/a");
  });
});

describe("diff keys and categories", () => {
  const mk = (id: string, url: string, data?: Record<string, unknown>): Finding => ({
    id,
    severity: "low",
    url,
    evidence: "e",
    fix: { kind: "html", recipe: "r", safe: true },
    verify: "v",
    ...(data ? { data } : {}),
  });
  const result = (findings: Finding[], pageUrls: string[]): CrawlResult =>
    ({
      shipseo: "test",
      findings,
      context: {
        origin: "https://s.example",
        pages: pageUrls.map((u) => ({ url: u, requestedUrl: u })),
      },
      summary: { findings: findings.length, pages: pageUrls.length },
    }) as unknown as CrawlResult;

  it("accepts attempted keys with a trailing slash", () => {
    expect(normaliseKey("title.missing https://s.example/a/")).toBe(findingKey(mk("title.missing", "https://s.example/a/")));
    expect(normaliseKey("  title.missing   https://s.example/a ")).toBe("title.missing https://s.example/a");
    const before = result([mk("title.missing", "https://s.example/a/")], ["https://s.example/a/"]);
    const after = result([], ["https://s.example/a/"]);
    const d = diff(before, after, ["title.missing https://s.example/a/"]);
    expect(d.fixed).toHaveLength(1);
    expect(d.fixedElsewhere).toHaveLength(0);
  });

  it("never counts a page the after-crawl did not fetch as fixed", () => {
    const before = result([mk("title.missing", "https://s.example/a/"), mk("title.missing", "https://s.example/b/")], ["https://s.example/a/", "https://s.example/b/"]);
    const after = result([], ["https://s.example/a/"]);
    const d = diff(before, after);
    expect(d.fixed.map((f) => f.url)).toEqual(["https://s.example/a/"]);
    expect(d.notRechecked.map((f) => f.url)).toEqual(["https://s.example/b/"]);
    expect(renderDiff(before, after, d)).toContain("Not re-checked (1)");
  });

  it("treats a threshold flip within the margin as borderline, not a regression", () => {
    const before = result([], ["https://s.example/contact/"]);
    const after = result(
      [
        mk("html.thin-server-html", "https://s.example/contact/", { wordCount: 199, threshold: 200 }),
        mk("html.thin-server-html", "https://s.example/empty/", { wordCount: 12, threshold: 200 }),
        mk("title.length", "https://s.example/t/", { length: 72, threshold: 70 }),
      ],
      ["https://s.example/contact/", "https://s.example/empty/", "https://s.example/t/"],
    );
    const d = diff(before, after);
    expect(d.borderline.map((f) => f.url)).toEqual(["https://s.example/contact/", "https://s.example/t/"]);
    expect(d.new.map((f) => f.url)).toEqual(["https://s.example/empty/"]);
  });
});

describe("recheck fetches every URL regardless of --max", () => {
  it("re-checks all pages from the baseline", async () => {
    const live = await serve(badSite);
    const local = await serve(() => goodSite(live.origin));
    try {
      const before = await audit({ url: live.origin + "/", max: 50 });
      const urls = [...new Set(before.context.pages.flatMap((p) => [p.requestedUrl, p.url]))];
      expect(urls.length).toBeGreaterThan(5);
      const after = await audit({ url: live.origin + "/", base: local.origin, urls, max: 3 });
      expect(after.context.pages.length).toBe(urls.length);
      expect(after.context.crawl.mode).toBe("recheck");
      expect(after.context.uaProbe).toEqual({});
      const d = diff(before, after);
      // Every page was fetched; the only findings left untested are on pages the fixed build no longer serves with a 200.
      const status = new Map(after.context.pages.map((p) => [p.url, p.status]));
      for (const f of d.notRechecked) expect(status.get(f.url)).not.toBe(200);
    } finally {
      await live.close();
      await local.close();
    }
  }, 30000);
});

describe("template detection", () => {
  const pages = (urls: string[]) => urls.map((u) => ({ url: u, status: 200, contentType: "text/html" })) as never;
  const fs = (urls: string[]) => urls.map((u) => ({ id: "x", url: u })) as Finding[];

  it("calls it a template when one section's pages all share the finding", () => {
    const articles = Array.from({ length: 20 }, (_, i) => `https://s/article/a${i}/`);
    const others = ["https://s/", "https://s/about/", "https://s/pricing/"];
    expect(scopeOf(fs(articles), pages([...articles, ...others])).label).toBe("template: /article/ (20 of 20 pages)");
  });

  it("calls it site-wide when nearly every page has it", () => {
    const all = Array.from({ length: 10 }, (_, i) => `https://s/p${i}/`);
    expect(scopeOf(fs(all), pages(all)).kind).toBe("site");
  });

  it("calls it pages otherwise", () => {
    const articles = Array.from({ length: 20 }, (_, i) => `https://s/article/a${i}/`);
    expect(scopeOf(fs(articles.slice(0, 3)), pages(articles)).label).toBe("3 pages");
  });
});
