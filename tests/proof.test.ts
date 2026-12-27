import { describe, expect, it } from "vitest";
import { diff } from "../src/diff.js";
import { parsePage } from "../src/page.js";
import type { CrawlResult, Finding } from "../src/types.js";

const O = "https://example.com";
const f = (id: string, url: string): Finding => ({ id, url, evidence: id } as unknown as Finding);
const crawl = (findings: Finding[], pages: { url: string; status: number }[], probes: boolean): CrawlResult =>
  ({
    findings,
    summary: { pages: pages.length, findings: findings.length },
    context: {
      origin: O,
      pages: pages.map((p) => ({ ...p, requestedUrl: p.url })),
      originVariants: probes ? [{ url: "http://www.example.com/", status: 200, hops: 1, finalUrl: O + "/" }] : [],
      uaProbe: probes ? { default: 200 } : {},
    },
  }) as unknown as CrawlResult;

describe("recheck proof only counts what it could test", () => {
  const before = crawl(
    [f("http.origin-redirect", "http://www.example.com/"), f("html.thin-server-html", O + "/daily/1/"), f("og.missing", O + "/terms/")],
    [{ url: O + "/", status: 200 }, { url: O + "/daily/1/", status: 200 }, { url: O + "/terms/", status: 200 }],
    true,
  );

  it("a local recheck (no probes, page now 404) does not claim the probe or the missing page as fixed", () => {
    const after = crawl([], [{ url: O + "/", status: 200 }, { url: O + "/daily/1/", status: 404 }, { url: O + "/terms/", status: 200 }], false);
    const d = diff(before, after, ["og.missing https://example.com/terms/"]);
    expect(d.fixed.map((x) => x.id)).toEqual(["og.missing"]);
    expect(d.fixedElsewhere).toEqual([]);
    expect(d.notRechecked.map((x) => x.id).sort()).toEqual(["html.thin-server-html", "http.origin-redirect"]);
  });

  it("a live recheck that ran the probes can still count the origin redirect as fixed", () => {
    const after = crawl([], [{ url: O + "/", status: 200 }, { url: O + "/daily/1/", status: 200 }, { url: O + "/terms/", status: 200 }], true);
    const d = diff(before, after);
    expect(d.fixed.map((x) => x.id).sort()).toEqual(["html.thin-server-html", "http.origin-redirect", "og.missing"]);
  });
});

describe("platform detection", () => {
  it("an article that mentions wp-content/ in its text is not WordPress", () => {
    const html = "<html><body><main><p>Attackers planted files in wp-content/uploads/ on hacked sites.</p></main></body></html>";
    expect(parsePage(html, O + "/article/x/").framework).toBeNull();
  });
  it("a page that loads assets from wp-content is WordPress", () => {
    const html = '<html><head><link rel="stylesheet" href="/wp-content/themes/a/style.css"></head><body></body></html>';
    expect(parsePage(html, O + "/").framework).toBe("WordPress");
  });
});

describe("selling signals", () => {
  it("a news story quoting money is not a shop; a price with a buy button is", () => {
    expect(parsePage("<html><body><p>The firm raised $100 million.</p><a href='/x'>Read more</a></body></html>", O + "/a/").commerce).toEqual({ price: true, buy: false });
    expect(parsePage("<html><body><p>£19.99</p><button>Buy now</button></body></html>", O + "/b/").commerce).toEqual({ price: true, buy: true });
    // A headline link that happens to contain "book a" is not a booking button.
    expect(parsePage("<html><body><p>$5m</p><a href='/a/'>Mars-1: how to book a payload on a rocket</a></body></html>", O + "/c/").commerce?.buy).toBe(false);
    expect(parsePage("<html><body><a href='/book/'>Book a service</a></body></html>", O + "/d/").commerce?.buy).toBe(true);
  });
});
