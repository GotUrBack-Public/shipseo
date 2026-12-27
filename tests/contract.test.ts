import { describe, expect, it } from "vitest";
import { allChecks, audit, diff, findingKey, type Finding } from "../src/index.js";
import { badSite } from "./fixtures/sites.js";
import { serve } from "./helpers/server.js";

/**
 * The contract (docs/CONTRACT.md). If a change makes one of these fail, it is a breaking change:
 * either revert it or bump the major version and update this file in the same commit.
 */

/** Released check ids. Add new ones at the end. Never rename or remove without a major version. */
const RELEASED_CHECKS = [
  "http.origin-redirect",
  "http.not-200",
  "http.redirect-chain",
  "http.mixed-host",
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
  "robots.sitemap-404",
  "sitemap.missing",
  "sitemap.invalid",
  "sitemap.no-lastmod",
  "sitemap.orphan",
  "links.broken-internal",
  "links.redirected-internal",
  "schema.invalid-json",
  "schema.missing-context",
  "schema.home-missing-org",
  "og.missing",
  "og.image-unreachable",
  "html.lang-missing",
  "html.viewport-missing",
  "html.thin-server-html",
  "images.alt-missing",
  "images.dimensions-missing",
  "hreflang.invalid-code",
  "hreflang.no-self",
  "hreflang.not-reciprocal",
  "hreflang.target-not-200",
  "ai.bots-blocked",
  "ai.bots-blocked-at-edge",
  "ai.llms-txt-missing",
  "ai.llms-txt-thin",
  "ai.training-bots-blocked",
  "ai.pages-blocked-for-ai",
  "ai.snippet-blocked",
  "ai.content-unstructured",
  "schema.org-no-sameas",
  "schema.article-incomplete",
  "sitemap.lastmod-format",
  "sitemap.curly-quotes",
  "schema.product-incomplete",
  "schema.localbusiness-incomplete",
  "schema.service-incomplete",
  "schema.offer-unmarked",
  "schema.page-missing",
  "robots.noindex-conflict",
  "robots.site-blocked",
  "local.phone-not-tappable",
  "local.contact-details-missing",
  "local.free-subdomain",
  "content.leftover-template",
  "local.nap-mismatch",
];

/** Deep provider ids are part of the contract too, even though they are not in allChecks. */
const RELEASED_DEEP_CHECKS = ["cwv.lcp", "cwv.inp", "cwv.cls", "perf.lab-score-low", "rank.not-in-top-20", "ai.overview-not-cited", "ai.not-cited"];

const SEVERITIES = ["critical", "high", "medium", "low"];
const KINDS = ["metadata", "redirect", "robots", "sitemap", "schema", "links", "content", "html"];
const ID_RE = /^[a-z0-9]+(\.[a-z0-9-]+)+$/;

function assertFindingShape(f: Finding) {
  expect(Object.keys(f).sort()).toEqual(expect.arrayContaining(["evidence", "fix", "id", "severity", "url", "verify"]));
  for (const k of Object.keys(f)) expect(["id", "severity", "url", "evidence", "fix", "verify", "data", "noindex"]).toContain(k);
  expect(f.id).toMatch(ID_RE);
  expect(SEVERITIES).toContain(f.severity);
  expect(() => new URL(f.url)).not.toThrow();
  expect(typeof f.evidence).toBe("string");
  expect(typeof f.verify).toBe("string");
  expect(KINDS).toContain(f.fix.kind);
  expect(typeof f.fix.recipe).toBe("string");
  expect(typeof f.fix.safe).toBe("boolean");
}

describe("contract", () => {
  it("every released check id still exists, no id was renamed, new ids are appended", () => {
    const ids = allChecks.map((c) => c.id);
    for (const id of RELEASED_CHECKS) expect(ids, `${id} was removed or renamed`).toContain(id);
    for (const id of ids) expect(RELEASED_CHECKS, `${id} is new: add it to RELEASED_CHECKS in tests/contract.test.ts and to docs/CONTRACT.md`).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of [...ids, ...RELEASED_DEEP_CHECKS]) expect(id).toMatch(ID_RE);
  });

  it("findings, summary, context and diff have the documented shape", async () => {
    const site = await serve(badSite);
    try {
      const r = await audit({ url: site.origin + "/", max: 50 });
      expect(typeof r.shipseo).toBe("string");
      expect(r.findings.length).toBeGreaterThan(10);
      for (const f of r.findings) assertFindingShape(f);

      expect(Object.keys(r.summary)).toEqual(expect.arrayContaining(["pages", "findings", "bySeverity", "safeFixes", "durationMs"]));
      expect(Object.keys(r.summary.bySeverity).sort()).toEqual(SEVERITIES.slice().sort());

      const ctx = r.context as unknown as Record<string, unknown>;
      for (const k of ["origin", "fetchOrigin", "startedAt", "pages", "robots", "sitemap", "linkStatus", "crawl", "profile"]) expect(ctx, k).toHaveProperty(k);
      for (const k of ["mode", "max", "hitMax", "allowedHosts", "refusedRequests"]) expect(r.context.crawl).toHaveProperty(k);
      expect(["discover", "recheck"]).toContain(r.context.crawl.mode);
      for (const p of r.context.pages) for (const k of ["url", "requestedUrl", "status", "title", "description", "h1s", "canonical", "internalLinks", "wordCount", "inSitemap"]) expect(p).toHaveProperty(k);

      const d = diff(r, r);
      expect(Object.keys(d).sort()).toEqual(["attempted", "borderline", "fixed", "fixedElsewhere", "new", "notRechecked", "stillOpen"]);
      expect(d.stillOpen.length).toBe(r.findings.length);

      // finding key: trailing slash removed, single space
      expect(findingKey({ ...r.findings[0], url: "https://x.example/a/" })).toBe(`${r.findings[0].id} https://x.example/a`);
    } finally {
      await site.close();
    }
  });

  it("the JSON written by the CLI parses back into the same shape, and exit codes hold", async () => {
    const { execFile } = await import("node:child_process");
    const { promisify } = await import("node:util");
    const { mkdtempSync, readFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const run = promisify(execFile);
    // The fixture server runs in this process, so the CLI must be spawned asynchronously or it can never be answered.
    const site = await serve(badSite);
    const out = mkdtempSync(join(tmpdir(), "shipseo-contract-"));
    try {
      await run("node", ["dist/cli.js", "check", site.origin + "/", "--max", "20", "--out", out, "--quiet"]);
      const r = JSON.parse(readFileSync(join(out, "before.json"), "utf8"));
      expect(Object.keys(r)).toEqual(expect.arrayContaining(["shipseo", "context", "findings", "summary"]));
      for (const f of r.findings) assertFindingShape(f);
      expect(readFileSync(join(out, "report.md"), "utf8")).toMatch(/^# ShipSEO report: /);
      const code = await run("node", ["dist/cli.js", "check", "http://127.0.0.1:9/", "--out", out, "--quiet"]).then(
        () => 0,
        (e: { code: number }) => e.code,
      );
      expect(code).toBe(2);
    } finally {
      await site.close();
    }
  }, 60000);
});
