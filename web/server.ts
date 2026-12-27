import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { isIP } from "node:net";
import { pathToFileURL } from "node:url";
import { allChecks, audit, headlines, NetworkPolicy, OriginUnreachableError, RobotsOptOutError, sitePlatform, VERSION } from "../src/index.js";
import type { CrawlResult, Finding, Platform } from "../src/index.js";
import { Limiter, ReportCache, type LimitConfig } from "./limits.js";

/**
 * The paste-a-URL web checker. One endpoint, POST /check, that runs the normal ShipSEO crawl with web limits and
 * streams progress back as server-sent events. No accounts, no database, no API keys for paid providers.
 *
 * Abuse controls, in the order a request meets them: CORS to the ShipSEO site, Cloudflare Turnstile, a site opt-out
 * list, per-visitor and global rate limits, a 15-minute report cache per site, a cap on crawls running at once, and
 * the crawler itself in public mode (no internal addresses, ports 80 and 443 only, robots.txt opt-out honoured).
 */

export interface CheckerConfig {
  port: number;
  /** Origins allowed to call the API from a browser, such as https://nate-dawg-519.github.io */
  allowedOrigins: string[];
  /** Cloudflare Turnstile secret. Undefined only when explicitly turned off for local testing. */
  turnstileSecret?: string;
  /** Hostnames a Turnstile token may come from. Empty means any. */
  turnstileHostnames: string[];
  /** How many proxies in front of the server append to X-Forwarded-For. 0 uses the socket address. Cloud Run: 1. */
  trustProxyHops: number;
  /** Sites that asked not to be checked. A domain covers its subdomains. */
  optOut: string[];
  maxPages: number;
  concurrency: number;
  timeLimitMs: number;
  maxLinkChecks: number;
  /** Crawls running at once before new ones are told the checker is busy */
  maxInFlight: number;
  limits: LimitConfig;
  /** Let the crawler reach private addresses and any port. Local testing only, never in production. */
  allowPrivate: boolean;
  /** Page that explains the crawler, linked from its user agent */
  aboutUrl: string;
  log: (line: string) => void;
  /** Replaces the Turnstile call, for tests */
  verifyTurnstile?: (token: string, ip: string) => Promise<boolean>;
}

export const DEFAULT_LIMITS: LimitConfig = { perVisitorHour: 3, perVisitorDay: 10, globalDay: 50, cacheMs: 15 * 60 * 1000 };

const list = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isFinite(n) && n >= 0 ? n : fallback;
};

export function configFromEnv(env: NodeJS.ProcessEnv = process.env): CheckerConfig {
  const turnstileSecret = env.TURNSTILE_SECRET || undefined;
  if (!turnstileSecret && env.SHIPSEO_WEB_NO_TURNSTILE !== "1") {
    throw new Error("TURNSTILE_SECRET is not set. Set it, or set SHIPSEO_WEB_NO_TURNSTILE=1 for local testing only.");
  }
  return {
    port: num(env.PORT, 8080),
    allowedOrigins: list(env.ALLOWED_ORIGINS ?? "https://nate-dawg-519.github.io"),
    turnstileSecret,
    turnstileHostnames: list(env.TURNSTILE_HOSTNAMES ?? "nate-dawg-519.github.io"),
    trustProxyHops: num(env.TRUST_PROXY_HOPS, 1),
    optOut: list(env.SHIPSEO_OPTOUT).map((d) => d.replace(/^www\./, "")),
    maxPages: num(env.SHIPSEO_WEB_MAX_PAGES, 100),
    concurrency: num(env.SHIPSEO_WEB_CONCURRENCY, 4),
    timeLimitMs: num(env.SHIPSEO_WEB_TIME_LIMIT_S, 45) * 1000,
    maxLinkChecks: num(env.SHIPSEO_WEB_MAX_LINK_CHECKS, 300),
    maxInFlight: num(env.SHIPSEO_WEB_MAX_IN_FLIGHT, 2),
    limits: {
      perVisitorHour: num(env.SHIPSEO_WEB_PER_HOUR, DEFAULT_LIMITS.perVisitorHour),
      perVisitorDay: num(env.SHIPSEO_WEB_PER_DAY, DEFAULT_LIMITS.perVisitorDay),
      globalDay: num(env.SHIPSEO_WEB_GLOBAL_DAY, DEFAULT_LIMITS.globalDay),
      cacheMs: num(env.SHIPSEO_WEB_CACHE_MIN, 15) * 60 * 1000,
    },
    allowPrivate: env.SHIPSEO_WEB_ALLOW_PRIVATE === "1",
    aboutUrl: env.SHIPSEO_WEB_ABOUT_URL ?? "https://nate-dawg-519.github.io/shipseo/check/#crawler",
    log: (line) => console.log(line),
  };
}

/** What the browser receives: the findings and enough context to render them, not the raw page data. */
export interface WebReport {
  shipseo: string;
  url: string;
  origin: string;
  checkedAt: string;
  summary: CrawlResult["summary"];
  findings: Finding[];
  /** Check ids that ran and found nothing */
  passed: string[];
  /** Website builder the site seems to use, for plain-English steps. null when unknown. */
  platform: Platform | null;
  /** WordPress SEO plugin in use, when one was spotted */
  seoPlugin: string | null;
  crawl: {
    pages: number;
    hitMax: boolean;
    robotsSkipped: number;
    timeLimitHit?: string;
    requestsByHost: Record<string, number>;
  };
  limits: { maxPages: number; timeLimitS: number };
  /** What to read first: the whole site hidden from Google, or a crawl that saw only a page or two. Absent from older servers. */
  headlines?: { blocked: string | null; fewPages: string | null };
}

export class InputError extends Error {}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");

/** Turn what the visitor typed into a start URL, or explain why not. */
export function normaliseTarget(input: unknown, allowPrivate = false): { url: string; site: string; host: string } {
  if (typeof input !== "string" || !input.trim()) throw new InputError("Enter the address of a site, such as example.com.");
  let raw = input.trim();
  if (raw.length > 2048) throw new InputError("That address is too long.");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = "https://" + raw;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new InputError("That does not look like a web address.");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new InputError("Only http and https addresses can be checked.");
  if (u.username || u.password) throw new InputError("Remove the user name or password from the address.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!allowPrivate) {
    if (u.port) throw new InputError("Only the standard ports (80 and 443) can be checked.");
    if (isIP(host)) throw new InputError("Enter a domain name rather than an IP address.");
    if (!host.includes(".") || host.endsWith(".")) throw new InputError("Enter a full domain name, such as example.com.");
    if (/(^|\.)(localhost|local|internal|intranet|lan|home\.arpa|corp)$/.test(host)) throw new InputError("Only public websites can be checked.");
  }
  u.hash = "";
  // site keys the cache and the in-flight crawls; it includes a port only in local testing, where ports are allowed.
  return { url: u.toString(), site: bare(host) + (u.port ? `:${u.port}` : ""), host: bare(host) };
}

function clientIp(req: IncomingMessage, hops: number): string {
  const xff = req.headers["x-forwarded-for"];
  if (hops > 0 && typeof xff === "string") {
    const parts = xff
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length >= hops) return parts[parts.length - hops];
  }
  return req.socket.remoteAddress ?? "unknown";
}

async function turnstile(secret: string, token: string, hostnames: string[]): Promise<boolean> {
  if (!token || token.length > 2048) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json()) as { success?: boolean; hostname?: string };
    if (!body.success) return false;
    return !hostnames.length || hostnames.includes((body.hostname ?? "").toLowerCase());
  } catch {
    return false;
  }
}

async function readJson(req: IncomingMessage, maxBytes = 8192): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    total += (chunk as Buffer).length;
    if (total > maxBytes) throw new InputError("Request too large.");
    chunks.push(chunk as Buffer);
  }
  try {
    const v = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch {
    /* fall through */
  }
  throw new InputError("Send JSON: {\"url\": \"example.com\", \"token\": \"...\"}.");
}

const RUN_IT_YOURSELF = "You can run the same check on your own machine with: npx shipseo check <your site>";

export function toWebReport(result: CrawlResult, url: string, cfg: Pick<CheckerConfig, "maxPages" | "timeLimitMs">): WebReport {
  const found = new Set(result.findings.map((f) => f.id));
  const c = result.context.crawl;
  return {
    shipseo: result.shipseo,
    url,
    origin: result.context.origin,
    checkedAt: new Date().toISOString(),
    summary: result.summary,
    findings: result.findings.slice(0, 2000),
    passed: [...new Set(allChecks.map((ch) => ch.id))].filter((id) => !found.has(id)).sort(),
    ...sitePlatform(result.context),
    crawl: {
      pages: result.context.pages.length,
      hitMax: c.hitMax,
      robotsSkipped: c.robotsSkipped ?? 0,
      ...(c.timeLimitHit ? { timeLimitHit: c.timeLimitHit } : {}),
      requestsByHost: c.requestsByHost,
    },
    limits: { maxPages: cfg.maxPages, timeLimitS: Math.round(cfg.timeLimitMs / 1000) },
    headlines: headlines(result),
  };
}

interface InFlight {
  listeners: Set<(event: string, data: unknown) => void>;
  done: Promise<void>;
}

export function createCheckerServer(cfg: CheckerConfig): Server {
  const limiter = new Limiter(cfg.limits);
  const cache = new ReportCache<WebReport>(cfg.limits.cacheMs);
  const inFlight = new Map<string, InFlight>();
  const userAgent = `Mozilla/5.0 (compatible; ShipSEO/${VERSION}; web checker; +${cfg.aboutUrl})`;
  const verify = cfg.verifyTurnstile ?? (cfg.turnstileSecret ? (t: string) => turnstile(cfg.turnstileSecret!, t, cfg.turnstileHostnames) : async () => true);

  const sweep = setInterval(() => {
    limiter.prune();
    cache.prune();
  }, 10 * 60 * 1000);
  sweep.unref();

  const cors = (req: IncomingMessage, res: ServerResponse) => {
    const origin = req.headers.origin;
    if (origin && cfg.allowedOrigins.includes(origin.toLowerCase())) {
      res.setHeader("access-control-allow-origin", origin);
      res.setHeader("access-control-allow-methods", "POST, OPTIONS");
      res.setHeader("access-control-allow-headers", "content-type");
      res.setHeader("access-control-max-age", "600");
    }
    res.setHeader("vary", "origin");
  };

  const json = (res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => {
    res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...headers });
    res.end(JSON.stringify(body));
  };

  const startCrawl = (url: string, site: string, first: (event: string, data: unknown) => void): InFlight => {
    // The first listener is registered before the crawl starts, because the crawler reports progress synchronously.
    const entry: InFlight = { listeners: new Set([first]), done: Promise.resolve() };
    const emit = (event: string, data: unknown) => {
      for (const l of entry.listeners) l(event, data);
    };
    const started = Date.now();
    entry.done = (async () => {
      try {
        const policy = new NetworkPolicy([], { publicOnly: true, allowPrivate: cfg.allowPrivate });
        const result = await audit({
          url,
          max: cfg.maxPages,
          concurrency: cfg.concurrency,
          timeoutMs: 10_000,
          timeLimitMs: cfg.timeLimitMs,
          maxLinkChecks: cfg.maxLinkChecks,
          honourRobotsOptOut: true,
          userAgent,
          deep: false,
          env: {},
          policy,
          progress: (message) => emit("progress", { message }),
        });
        const report = toWebReport(result, url, cfg);
        cache.set(site, report);
        cfg.log(`check finished: ${report.crawl.pages} pages, ${report.summary.findings} findings, ${((Date.now() - started) / 1000).toFixed(1)}s`);
        emit("result", { report, cached: false });
      } catch (e) {
        const err = e as Error;
        let code = "failed";
        let message = `The check could not finish. ${RUN_IT_YOURSELF}`;
        if (e instanceof RobotsOptOutError) {
          code = "robots-opt-out";
          message = "This site's robots.txt asks ShipSEO not to crawl it, so the web checker will not. If it is your site, run the check yourself with npx shipseo check.";
        } else if (e instanceof OriginUnreachableError) {
          code = "unreachable";
          message = /internal address|refused/.test(err.message)
            ? "That site points at a private or internal address, so the web checker will not fetch it."
            : `ShipSEO could not reach that site (${err.message.match(/\(([^)]*?)\.? If this runs/)?.[1] ?? "no response"}). Check the address and try again.`;
        }
        cfg.log(`check failed: ${err.name}`);
        emit("error", { code, message });
      } finally {
        inFlight.delete(site);
      }
    })();
    inFlight.set(site, entry);
    return entry;
  };

  const handleCheck = async (req: IncomingMessage, res: ServerResponse) => {
    let body: Record<string, unknown>;
    let target: { url: string; site: string; host: string };
    try {
      body = await readJson(req);
      target = normaliseTarget(body.url, cfg.allowPrivate);
    } catch (e) {
      if (e instanceof InputError) return json(res, 400, { error: "bad-input", message: e.message });
      throw e;
    }
    if (cfg.optOut.some((d) => target.host === d || target.host.endsWith("." + d))) {
      return json(res, 403, { error: "opted-out", message: "The owner of this site has asked for it not to be checked here." });
    }
    const ip = clientIp(req, cfg.trustProxyHops);
    if (!(await verify(typeof body.token === "string" ? body.token : "", ip))) {
      return json(res, 403, { error: "turnstile", message: "The anti-bot check did not pass. Reload the page and try again." });
    }

    const cached = cache.get(target.site);
    const running = inFlight.get(target.site);
    const visitor = limiter.visitorKey(ip);
    if (!cached && !running) {
      const verdict = limiter.check(visitor);
      if (!verdict.ok) {
        const message =
          verdict.reason === "global-day"
            ? `The web checker has done all the checks it can today. ${RUN_IT_YOURSELF}`
            : `You have used your free web checks for ${verdict.reason === "visitor-hour" ? "this hour" : "today"}. ${RUN_IT_YOURSELF}`;
        return json(res, 429, { error: verdict.reason, message, retryAfterS: verdict.retryAfterS }, { "retry-after": String(verdict.retryAfterS) });
      }
      if (inFlight.size >= cfg.maxInFlight) {
        return json(res, 503, { error: "busy", message: `The checker is busy right now. Try again in a minute. ${RUN_IT_YOURSELF}` }, { "retry-after": "30" });
      }
    }

    res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" });
    const send = (event: string, data: unknown) => {
      if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    if (cached) {
      send("result", { report: cached.value, cached: true, ageS: Math.round((Date.now() - cached.at) / 1000) });
      return res.end();
    }

    let entry = running;
    if (entry) send("progress", { message: "this site is already being checked; joining that check" });
    else {
      limiter.take(visitor);
      send("progress", { message: `starting: up to ${cfg.maxPages} pages, ${Math.round(cfg.timeLimitMs / 1000)}s limit` });
    }
    const ping = setInterval(() => res.write(": keep-alive\n\n"), 15_000);
    const listener = (event: string, data: unknown) => {
      send(event, data);
      if (event !== "progress") {
        clearInterval(ping);
        res.end();
      }
    };
    res.on("close", () => {
      clearInterval(ping);
      entry?.listeners.delete(listener);
    });
    if (entry) entry.listeners.add(listener);
    else entry = startCrawl(target.url, target.site, listener);
  };

  const server = createServer(async (req, res) => {
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("cache-control", "no-store");
    res.setHeader("referrer-policy", "no-referrer");
    cors(req, res);
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    try {
      if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
      }
      // Cloud Run reserves paths ending in "z", so /healthz never reaches the app there; /health does.
      if (path === "/health" || path === "/healthz") return json(res, 200, { ok: true });
      if (path === "/" && (req.method === "GET" || req.method === "HEAD")) {
        return json(res, 200, { service: "ShipSEO web checker", version: VERSION, about: cfg.aboutUrl, use: "POST /check {url, token}" });
      }
      if (path === "/check") {
        if (req.method !== "POST") return json(res, 405, { error: "method", message: "Use POST." }, { allow: "POST, OPTIONS" });
        return await handleCheck(req, res);
      }
      return json(res, 404, { error: "not-found", message: "Not found." });
    } catch (e) {
      cfg.log(`request error: ${(e as Error).name}`);
      if (!res.headersSent) json(res, 500, { error: "internal", message: "Something went wrong on the server." });
      else res.end();
    }
  });
  server.requestTimeout = cfg.timeLimitMs + 60_000;
  server.on("close", () => clearInterval(sweep));
  return server;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const cfg = configFromEnv();
  if (cfg.allowPrivate) cfg.log("WARNING: SHIPSEO_WEB_ALLOW_PRIVATE=1. The crawler can reach private addresses. Never run this in production.");
  if (!cfg.turnstileSecret) cfg.log("WARNING: Turnstile is off (SHIPSEO_WEB_NO_TURNSTILE=1). Local testing only.");
  const server = createCheckerServer(cfg);
  server.listen(cfg.port, () => cfg.log(`ShipSEO web checker ${VERSION} listening on :${cfg.port}`));
  const stop = () => server.close(() => process.exit(0));
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
