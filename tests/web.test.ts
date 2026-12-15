import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { configFromEnv, createCheckerServer, normaliseTarget, type CheckerConfig } from "../web/server.js";
import { page, serve, type Running } from "./helpers/server.js";

const closers: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  while (closers.length) await closers.pop()!();
});

async function checker(over: Partial<CheckerConfig> = {}) {
  const lines: string[] = [];
  const cfg: CheckerConfig = {
    ...configFromEnv({ SHIPSEO_WEB_NO_TURNSTILE: "1", TRUST_PROXY_HOPS: "0" }),
    allowPrivate: true,
    maxPages: 5,
    verifyTurnstile: async (token) => token === "good",
    log: (l) => lines.push(l),
    ...over,
  };
  const server = createCheckerServer(cfg);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  closers.push(() => new Promise((r) => server.close(r)));
  return { api: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, lines };
}

async function fixture(routes: Parameters<typeof serve>[0]): Promise<Running> {
  const s = await serve(routes);
  closers.push(s.close);
  return s;
}

async function check(api: string, url: string, token = "good", headers: Record<string, string> = {}) {
  const res = await fetch(api + "/check", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ url, token }) });
  const text = await res.text();
  const events = res.headers.get("content-type")?.startsWith("text/event-stream")
    ? text
        .split("\n\n")
        .filter((b) => b.startsWith("event:"))
        .map((b) => ({ event: b.match(/^event: (.*)$/m)![1], data: JSON.parse(b.match(/^data: (.*)$/m)![1]) }))
    : [];
  return { res, text, events };
}

describe("normaliseTarget", () => {
  it("accepts a bare domain and keeps the path", () => {
    expect(normaliseTarget("example.com")).toEqual({ url: "https://example.com/", site: "example.com", host: "example.com" });
    expect(normaliseTarget(" http://www.Example.co.uk/blog/#top ")).toEqual({ url: "http://www.example.co.uk/blog/", site: "example.co.uk", host: "example.co.uk" });
  });

  it("refuses anything that is not a public site on a standard port", () => {
    for (const bad of ["", "ftp://example.com", "http://127.0.0.1/", "http://[::1]/", "example.com:8080", "https://user:pw@example.com", "localhost", "printer.local", "intranet", "x".repeat(3000)]) {
      expect(() => normaliseTarget(bad), bad).toThrow();
    }
  });
});

describe("web checker API", () => {
  it("streams progress then a report with findings and passed checks", async () => {
    const site = await fixture((origin) => ({ "/": { body: page({ title: null, links: ["/a/"], canonical: origin + "/" }) }, "/a/": { body: page({}) } }));
    const { api, lines } = await checker();
    const { res, events } = await check(api, site.origin + "/");
    expect(res.status).toBe(200);
    expect(events.some((e) => e.event === "progress")).toBe(true);
    const result = events.find((e) => e.event === "result")!;
    expect(result.data.cached).toBe(false);
    expect(result.data.report.crawl.pages).toBe(2);
    expect(result.data.report.findings.some((f: { id: string }) => f.id === "title.missing")).toBe(true);
    expect(result.data.report.passed.length).toBeGreaterThan(10);
    expect(result.data.report.limits).toEqual({ maxPages: 5, timeLimitS: 45 });
    // Logs carry counts, never the site or the visitor.
    expect(lines.join("\n")).not.toContain("127.0.0.1");
  });

  it("serves a repeat check of the same site from the cache without crawling again", async () => {
    let hits = 0;
    const site = await fixture({ "/": { body: page({}) } });
    site.server.on("request", () => hits++);
    const { api } = await checker();
    await check(api, site.origin + "/");
    const before = hits;
    const again = await check(api, site.origin + "/");
    expect(again.events.at(-1)!.data.cached).toBe(true);
    expect(hits).toBe(before);
  });

  it("rejects bad input, a failed Turnstile check and opted-out sites before crawling", async () => {
    const { api } = await checker({ optOut: ["127.0.0.1"] });
    expect((await check(api, "not a url at all ::")).res.status).toBe(400);
    expect((await check(api, "http://127.0.0.1/", "bad")).res.status).toBe(403);
    const opted = await check(api, "http://127.0.0.1/");
    expect(opted.res.status).toBe(403);
    expect(JSON.parse(opted.text).error).toBe("opted-out");
  });

  it("limits fresh crawls per visitor and says how to run it locally", async () => {
    const a = await fixture({ "/": { body: page({}) } });
    const b = await fixture({ "/": { body: page({}) } });
    const { api } = await checker({ limits: { perVisitorHour: 1, perVisitorDay: 10, globalDay: 300, cacheMs: 60_000 } });
    expect((await check(api, a.origin + "/")).res.status).toBe(200);
    const second = await check(api, b.origin + "/");
    expect(second.res.status).toBe(429);
    expect(second.res.headers.get("retry-after")).toMatch(/^\d+$/);
    expect(JSON.parse(second.text).message).toContain("npx shipseo check");
    // A cached site does not count against the limit.
    expect((await check(api, a.origin + "/")).res.status).toBe(200);
  });

  it("reports a robots.txt opt-out as an error event, not a crawl", async () => {
    const site = await fixture({ "/robots.txt": { body: "User-agent: ShipSEO\nDisallow: /\n" }, "/": { body: page({}) } });
    const { api } = await checker();
    const { events } = await check(api, site.origin + "/");
    const err = events.find((e) => e.event === "error")!;
    expect(err.data.code).toBe("robots-opt-out");
  });

  it("outside local testing, refuses IP addresses and non-standard ports at the form", async () => {
    const site = await fixture({ "/": { body: page({}) } });
    const { api } = await checker({ allowPrivate: false });
    // The form refuses IPs and ports, so go straight at the crawl guard by asking for a name that resolves locally.
    const res = await check(api, site.origin + "/");
    expect(res.res.status).toBe(400);
  });

  it("sends CORS headers to the ShipSEO site only", async () => {
    const { api } = await checker({ allowedOrigins: ["https://nate-dawg-519.github.io"] });
    const ok = await fetch(api + "/check", { method: "OPTIONS", headers: { origin: "https://nate-dawg-519.github.io" } });
    expect(ok.headers.get("access-control-allow-origin")).toBe("https://nate-dawg-519.github.io");
    const other = await fetch(api + "/check", { method: "OPTIONS", headers: { origin: "https://evil.example" } });
    expect(other.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("refuses to start without a Turnstile secret unless told it is a local test", () => {
    expect(() => configFromEnv({})).toThrow(/TURNSTILE_SECRET/);
    expect(configFromEnv({ TURNSTILE_SECRET: "x" }).turnstileSecret).toBe("x");
  });
});
