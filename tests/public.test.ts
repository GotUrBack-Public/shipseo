import { createServer } from "node:http";
import { gzipSync, brotliCompressSync } from "node:zlib";
import type { LookupAddress } from "node:dns";
import { describe, expect, it } from "vitest";
import { audit, guardedFetch, makePublicLookup, NetworkPolicy, nodeFetch, PortNotAllowedError, PrivateAddressError, RobotsOptOutError } from "../src/index.js";
import { page, serve } from "./helpers/server.js";

/** A fake DNS that answers from a table, for testing the connect-time guard without real DNS. */
function fakeDns(table: Record<string, string[]>) {
  let calls = 0;
  const base = (host: string, _o: unknown, cb: (err: NodeJS.ErrnoException | null, a: LookupAddress[]) => void) => {
    calls++;
    const addrs = table[host];
    if (!addrs) return cb(Object.assign(new Error("ENOTFOUND"), { code: "ENOTFOUND" }), []);
    cb(null, addrs.map((address) => ({ address, family: address.includes(":") ? 6 : 4 })));
  };
  return { base, calls: () => calls };
}

describe("public mode network policy", () => {
  it("gives the named site no exception from the internal-address check", async () => {
    const site = await serve({ "/": { body: "ok" } });
    try {
      const p = new NetworkPolicy([], { publicOnly: true });
      p.trust("localhost");
      await expect(guardedFetch(p)("http://localhost/")).rejects.toBeInstanceOf(PrivateAddressError);
      const q = new NetworkPolicy([], { publicOnly: true });
      q.trust(site.origin);
      await expect(guardedFetch(q)(site.origin + "/")).rejects.toBeInstanceOf(PortNotAllowedError);
    } finally {
      await site.close();
    }
  });

  it("refuses metadata, private and mapped addresses given as literals", async () => {
    for (const url of ["http://169.254.169.254/latest/meta-data/", "http://10.1.2.3/", "http://[::ffff:127.0.0.1]/", "http://[fd00::1]/", "http://100.64.0.1/"]) {
      const p = new NetworkPolicy([], { publicOnly: true });
      p.trust(url);
      await expect(guardedFetch(p)(url)).rejects.toBeInstanceOf(PrivateAddressError);
    }
  });

  it("allows only http and https on ports 80 and 443", async () => {
    for (const url of ["http://example.com:8080/", "https://example.com:8443/", "ftp://example.com/"]) {
      const p = new NetworkPolicy(["example.com"], { publicOnly: true });
      await expect(guardedFetch(p)(url)).rejects.toBeInstanceOf(PortNotAllowedError);
    }
  });

  it("the connect-time lookup refuses a name that resolves to an internal address (DNS rebinding)", async () => {
    const dns = fakeDns({ "rebind.test": ["93.184.215.14", "127.0.0.1"], "public.test": ["93.184.215.14"] });
    const lookup = makePublicLookup(dns.base);
    const ask = (host: string, all: boolean) =>
      new Promise<{ err: (Error & { code?: string }) | null; result: unknown }>((resolve) =>
        (lookup as unknown as (h: string, o: object, cb: (e: Error | null, r?: unknown) => void) => void)(host, { all }, (err, result) => resolve({ err: err as Error & { code?: string }, result })),
      );
    const bad = await ask("rebind.test", true);
    expect(bad.err?.code).toBe("ESHIPSEO_INTERNAL");
    const good = await ask("public.test", false);
    expect(good.err).toBeNull();
    expect(good.result).toBe("93.184.215.14");
  });

  it("nodeFetch connects through the lookup it is given and turns a refusal into an error", async () => {
    const site = await serve({ "/": { body: "<html><title>pinned</title></html>" } });
    try {
      const port = new URL(site.origin).port;
      const allowAll = fakeDns({ "fixture.test": ["127.0.0.1"] });
      // A lookup that does not check, to prove the socket really uses the lookup it is handed.
      const passThrough = ((host: string, o: { all?: boolean }, cb: (...a: unknown[]) => void) =>
        allowAll.base(host, o, (e, a) => (e ? cb(e) : o.all ? cb(null, a) : cb(null, a[0].address, a[0].family)))) as never;
      const res = await nodeFetch(`http://fixture.test:${port}/`, {}, { lookup: passThrough });
      expect(res.status).toBe(200);
      expect(await res.text()).toContain("pinned");
      expect(allowAll.calls()).toBe(1);
      const guarded = makePublicLookup(fakeDns({ "fixture.test": ["127.0.0.1"] }).base);
      await expect(nodeFetch(`http://fixture.test:${port}/`, {}, { lookup: guarded })).rejects.toMatchObject({ code: "ESHIPSEO_INTERNAL" });
    } finally {
      await site.close();
    }
  });

  it("nodeFetch decompresses gzip and brotli, keeps redirects unfollowed and honours HEAD", async () => {
    const html = "<html><title>compressed body</title></html>";
    const server = createServer((req, res) => {
      if (req.url === "/gz") return res.writeHead(200, { "content-encoding": "gzip", "content-type": "text/html" }).end(gzipSync(html));
      if (req.url === "/br") return res.writeHead(200, { "content-encoding": "br", "content-type": "text/html" }).end(brotliCompressSync(html));
      if (req.url === "/move") return res.writeHead(301, { location: "/gz" }).end();
      res.writeHead(200, { "content-type": "text/html" }).end(html);
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
    const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    try {
      expect(await (await nodeFetch(origin + "/gz")).text()).toBe(html);
      expect(await (await nodeFetch(origin + "/br")).text()).toBe(html);
      const moved = await nodeFetch(origin + "/move");
      expect(moved.status).toBe(301);
      expect(moved.headers.get("location")).toBe("/gz");
      const head = await nodeFetch(origin + "/", { method: "HEAD" });
      expect(head.status).toBe(200);
      expect(head.body).toBeNull();
    } finally {
      await new Promise((r) => server.close(r));
    }
  });
});

describe("web limits on the crawler", () => {
  it("refuses the whole check when robots.txt disallows ShipSEO, before any page request", async () => {
    const hits: string[] = [];
    const site = await serve(
      {
        "/robots.txt": { body: "User-agent: ShipSEO\nDisallow: /\n\nUser-agent: *\nAllow: /\n" },
        "/": { body: page({}) },
      },
      (p) => hits.push(p),
    );
    try {
      await expect(audit({ url: site.origin + "/", honourRobotsOptOut: true, deep: false })).rejects.toBeInstanceOf(RobotsOptOutError);
      expect(hits).toEqual(["/robots.txt"]);
    } finally {
      await site.close();
    }
  });

  it("a Disallow for other bots does not stop the check", async () => {
    const site = await serve({ "/robots.txt": { body: "User-agent: BadBot\nDisallow: /\n" }, "/": { body: page({}) } });
    try {
      const r = await audit({ url: site.origin + "/", honourRobotsOptOut: true, deep: false, max: 2 });
      expect(r.context.pages.length).toBe(1);
    } finally {
      await site.close();
    }
  });

  it("stops at the time limit and says the report is partial", async () => {
    const links = Array.from({ length: 30 }, (_, i) => `/p${i}/`);
    const routes: Record<string, { body: string }> = { "/": { body: page({ links }) } };
    for (const l of links) routes[l] = { body: page({}) };
    const server = await serve(routes);
    // Slow every page down so the budget runs out part way through.
    const handlers = server.server.listeners("request");
    server.server.removeAllListeners("request");
    server.server.on("request", (req, res) => setTimeout(() => (handlers[0] as (a: unknown, b: unknown) => void)(req, res), 150));
    try {
      const r = await audit({ url: server.origin + "/", timeLimitMs: 900, concurrency: 2, deep: false, max: 100 });
      expect(r.context.pages.length).toBeLessThan(31);
      expect(r.context.crawl.timeLimitHit).toMatch(/time limit/);
      expect(r.summary.partial).toMatch(/time limit/);
    } finally {
      await server.close();
    }
  });

  it("caps the number of linked URLs it status-checks", async () => {
    const links = Array.from({ length: 12 }, (_, i) => `/l${i}/`);
    const site = await serve({ "/": { body: page({ links }) } });
    try {
      const r = await audit({ url: site.origin + "/", max: 1, maxLinkChecks: 5, deep: false });
      expect(r.context.crawl.linkTargets).toBe(5);
    } finally {
      await site.close();
    }
  });
});
