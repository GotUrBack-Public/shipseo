import { describe, expect, it } from "vitest";
import { audit, diff, findingKey, renderDiff } from "../src/index.js";
import { badSite, goodSite } from "./fixtures/sites.js";
import { serve } from "./helpers/server.js";

/**
 * The core loop: crawl the "live" site, then re-check the same URLs against a "local build"
 * on a different origin, keyed back to the live origin so the diff lines up.
 */
describe("recheck against a local build", () => {
  it("maps local-build URLs back to the live origin and diffs cleanly", async () => {
    const live = await serve(badSite);
    // The "fixed build" is the good site, but it must answer for the live origin's URLs, so it
    // is generated with the live origin baked into canonicals and the sitemap.
    const local = await serve(() => goodSite(live.origin));
    try {
      const before = await audit({ url: live.origin + "/", max: 50 });
      const urls = [...new Set(before.context.pages.flatMap((p) => [p.requestedUrl, p.url]))];
      const after = await audit({ url: live.origin + "/", base: local.origin, urls, max: 50 });

      // Every after-page is reported under the live origin, never the local one.
      for (const p of after.context.pages) expect(p.url.startsWith(live.origin)).toBe(true);
      for (const f of after.findings) expect(f.url.startsWith(live.origin)).toBe(true);

      const attempted = before.findings.filter((f) => f.fix.safe).map(findingKey);
      const d = diff(before, after, attempted);

      expect(d.fixed.length).toBeGreaterThan(0);
      expect(d.fixed.every((f) => f.fix.safe)).toBe(true);
      // Unsafe findings that vanished are credited elsewhere, not claimed.
      // (or, where the good build dropped the page, left as not re-checked).
      expect([...d.fixedElsewhere, ...d.notRechecked].some((f) => f.id === "title.duplicate")).toBe(true);
      expect(d.fixed.some((f) => f.id === "title.duplicate")).toBe(false);
      // Nothing from before should still be open on the good build except URLs the good build does not have.
      for (const f of d.stillOpen) expect(f.id).toBe("http.not-200");

      const md = renderDiff(before, after, d);
      expect(md).toMatch(/^## ShipSEO: \d+ fixed, \d+ still open, \d+ new/);
      expect(md).toContain("Fixed, but not by this change");
    } finally {
      await live.close();
      await local.close();
    }
  }, 30000);

  it("reports a regression as new", async () => {
    const live = await serve(goodSite);
    const broken = await serve(() => {
      const s = goodSite(live.origin);
      s["/about/"] = { body: s["/about/"].body!.replace(/<title>.*?<\/title>/, "") };
      return s;
    });
    try {
      const before = await audit({ url: live.origin + "/", max: 10 });
      const after = await audit({ url: live.origin + "/", base: broken.origin, urls: before.context.pages.map((p) => p.url), max: 10 });
      const d = diff(before, after);
      expect(d.new.map((f) => f.id)).toContain("title.missing");
      expect(renderDiff(before, after, d)).toContain("regression");
    } finally {
      await live.close();
      await broken.close();
    }
  }, 30000);
});
