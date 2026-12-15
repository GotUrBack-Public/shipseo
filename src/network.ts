import { BlockList, isIP, type LookupFunction } from "node:net";
import { lookup } from "node:dns/promises";
import { lookup as lookupCallback, type LookupAddress } from "node:dns";

/**
 * The network boundary. Every outbound request ShipSEO makes goes through `guardedFetch`,
 * which refuses any host that is not on the allowlist. The allowlist is the target site
 * plus providers the user explicitly connected. Nothing else, ever.
 *
 * This is what lets the README say "nothing leaves your machine" and mean it.
 */

export class HostNotAllowedError extends Error {
  constructor(public readonly url: string, public readonly allowed: string[]) {
    super(`Refused request to ${url}: host is not the target site or a connected provider (allowed: ${allowed.join(", ") || "none"})`);
    this.name = "HostNotAllowedError";
  }
}

/** A request refused because the host resolves to a loopback, private, link-local or metadata address. */
export class PrivateAddressError extends HostNotAllowedError {
  constructor(url: string, public readonly address: string) {
    super(url, []);
    this.message = `Refused request to ${url}: it resolves to ${address}, a private or internal address. Pass the address itself as the site (or --base) to check a local build`;
    this.name = "PrivateAddressError";
  }
}

/** A request refused in public mode because of its scheme or port. Public mode allows http and https on ports 80 and 443 only. */
export class PortNotAllowedError extends HostNotAllowedError {
  constructor(url: string) {
    super(url, []);
    this.message = `Refused request to ${url}: only http and https on ports 80 and 443 are allowed`;
    this.name = "PortNotAllowedError";
  }
}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");

/** Loopback, private, carrier-grade NAT, link-local (cloud metadata), benchmark, multicast and reserved ranges. */
const INTERNAL = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const)
  INTERNAL.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const)
  INTERNAL.addSubnet(net, prefix, "ipv6");

/** True for an IP address that is not on the public internet. IPv4-mapped IPv6 (::ffff:10.0.0.1) is unwrapped first. */
export function isInternalAddress(address: string): boolean {
  let a = address.replace(/^\[|\]$/g, "");
  const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) a = mapped[1];
  const kind = isIP(a);
  if (kind === 4) return INTERNAL.check(a, "ipv4");
  if (kind === 6) return INTERNAL.check(a, "ipv6");
  return false;
}

export interface NetworkPolicyOptions {
  /** Let any allowed host resolve to a private address. Off by default; tests and fully local setups turn it on. */
  allowPrivate?: boolean;
  /**
   * Strict mode for a shared server, such as the web checker, where the site comes from a stranger. The site the
   * user named gets no exception from the internal-address check, only http and https on ports 80 and 443 are
   * allowed, and every connection goes to an address that was checked at connect time, so a DNS answer that
   * changes between the check and the request (DNS rebinding) cannot reach an internal address.
   */
  publicOnly?: boolean;
}

export class NetworkPolicy {
  private hosts = new Set<string>();
  /** Hosts the user named (the site, --base, a provider override). These may be private: the user asked for them. */
  private trusted = new Set<string>();
  /** Hosts that were let in for one purpose only (an off-site sitemap). Listed in the report, not allowed for pages. */
  private scoped = new Set<string>();
  private verdicts = new Map<string, string | null>();
  private readonly allowPrivate: boolean;
  readonly publicOnly: boolean;
  /** Every host that was refused, for the report and for tests */
  readonly refused: string[];
  /** Request count per host, for the report and for provider cost estimates */
  readonly counts: Map<string, number>;

  constructor(hosts: string[] = [], opts: NetworkPolicyOptions = {}, shared?: { refused: string[]; counts: Map<string, number> }) {
    this.allowPrivate = Boolean(opts.allowPrivate);
    this.publicOnly = Boolean(opts.publicOnly);
    this.refused = shared?.refused ?? [];
    this.counts = shared?.counts ?? new Map();
    for (const h of hosts) this.allow(h);
  }

  /** Allow a hostname. Accepts a hostname or a URL; www. and non-www are treated as the same host. */
  allow(hostOrUrl: string): void {
    this.hosts.add(bare(hostOf(hostOrUrl)));
  }

  /** Allow a host the user named themselves. It may resolve to a private address, such as a local build. */
  trust(hostOrUrl: string): void {
    const h = bare(hostOf(hostOrUrl));
    this.hosts.add(h);
    this.trusted.add(h);
  }

  /**
   * A policy that also allows one more host, for one job (fetching a sitemap that lives on a CDN). It shares this
   * policy's counters, so the host shows in the report, but the host is never added here, so pages cannot use it.
   */
  scopedTo(hostOrUrl: string): NetworkPolicy {
    const child = new NetworkPolicy([], { allowPrivate: this.allowPrivate, publicOnly: this.publicOnly }, { refused: this.refused, counts: this.counts });
    for (const h of this.hosts) child.hosts.add(h);
    for (const h of this.trusted) child.trusted.add(h);
    child.verdicts = this.verdicts;
    const extra = bare(hostOf(hostOrUrl));
    child.hosts.add(extra);
    this.scoped.add(extra);
    return child;
  }

  allowed(): string[] {
    // A sitemap-only host is listed once it was actually contacted.
    return [...new Set([...this.hosts, ...[...this.scoped].filter((h) => this.counts.has(h))])].sort();
  }

  isAllowed(url: string): boolean {
    try {
      const h = bare(new URL(url).hostname);
      for (const a of this.hosts) if (h === a || h.endsWith("." + a)) return true;
      return false;
    } catch {
      return false;
    }
  }

  check(url: string): void {
    if (!this.isAllowed(url)) {
      this.refused.push(url);
      throw new HostNotAllowedError(url, this.allowed());
    }
  }

  /** True when requests must connect only to addresses checked at connect time (public mode, private addresses not allowed). */
  get pinsConnections(): boolean {
    return this.publicOnly && !this.allowPrivate;
  }

  /** Count a request that passed every check. */
  count(url: string): void {
    const h = bare(new URL(url).hostname);
    this.counts.set(h, (this.counts.get(h) ?? 0) + 1);
  }

  /**
   * Refuse a host that resolves to an internal address, unless the user named that host. This stops a site's
   * robots.txt, sitemap, redirect or DNS from steering requests at the machine's own network or a cloud metadata service.
   * The answer is cached per host for the run.
   */
  async checkAddress(url: string): Promise<void> {
    if (this.allowPrivate) return;
    const u = new URL(url);
    if (this.publicOnly && !isPublicPort(u)) {
      this.refused.push(url);
      throw new PortNotAllowedError(url);
    }
    const hostname = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
    if (this.trusted.has(bare(hostname)) && !this.publicOnly) return;
    let verdict = this.verdicts.get(hostname);
    if (verdict === undefined) {
      verdict = null;
      if (isIP(hostname)) {
        if (isInternalAddress(hostname)) verdict = hostname;
      } else {
        try {
          const addrs = await lookup(hostname, { all: true, verbatim: true });
          verdict = addrs.find((a) => isInternalAddress(a.address))?.address ?? null;
        } catch {
          verdict = null; // DNS failure: let fetch report it the usual way
        }
      }
      this.verdicts.set(hostname, verdict);
    }
    if (verdict) {
      this.refused.push(url);
      throw new PrivateAddressError(url, verdict);
    }
  }
}

function isPublicPort(u: URL): boolean {
  if (u.protocol === "http:") return u.port === "" || u.port === "80";
  if (u.protocol === "https:") return u.port === "" || u.port === "443";
  return false;
}

/** The error a guarded DNS lookup returns when a name resolves to an internal address. */
class InternalLookupError extends Error {
  readonly code = "ESHIPSEO_INTERNAL";
  constructor(readonly address: string) {
    super(`resolves to internal address ${address}`);
  }
}

type BaseLookup = (hostname: string, options: { all: true; verbatim?: boolean; family?: number }, cb: (err: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => void) => void;

/**
 * A DNS lookup for sockets that refuses internal addresses. Used as the connection's own lookup, so the address the
 * socket connects to is the address that was checked. Pass another base lookup in tests.
 */
export function makePublicLookup(base: BaseLookup = lookupCallback as unknown as BaseLookup): LookupFunction {
  return ((hostname: string, options: { all?: boolean; family?: number }, callback: (...args: unknown[]) => void) => {
    base(hostname, { all: true, verbatim: true, ...(options?.family ? { family: options.family } : {}) }, (err, addresses) => {
      if (err) return callback(err);
      const bad = addresses.find((a) => isInternalAddress(a.address));
      if (bad) return callback(new InternalLookupError(bad.address));
      if (!addresses.length) return callback(Object.assign(new Error(`no addresses for ${hostname}`), { code: "ENOTFOUND" }));
      if (options?.all) return callback(null, addresses);
      callback(null, addresses[0].address, addresses[0].family);
    });
  }) as LookupFunction;
}

const publicLookup = makePublicLookup();

function hostOf(hostOrUrl: string): string {
  try {
    if (/^https?:\/\//i.test(hostOrUrl)) return new URL(hostOrUrl).hostname;
  } catch {
    /* keep as given */
  }
  return hostOrUrl;
}

/** fetch that refuses hosts outside the policy, and internal addresses the user did not name. Same signature as fetch. */
export function guardedFetch(policy: NetworkPolicy): typeof fetch {
  return async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    policy.check(url);
    await policy.checkAddress(url);
    policy.count(url);
    if (policy.pinsConnections) {
      try {
        return await nodeFetch(url, init, { lookup: publicLookup });
      } catch (e) {
        if (e instanceof InternalLookupError) {
          policy.refused.push(url);
          throw new PrivateAddressError(url, e.address);
        }
        throw e;
      }
    }
    try {
      return await fetch(input, init);
    } catch (e) {
      // Node's fetch caps response headers at 16 KB. Some sites (large CSP and cookie headers) exceed it and
      // would read as dead. Fall back to node:http(s) with a bigger cap for that one request; the policy check above still applies.
      if (errorCode(e) === "UND_ERR_HEADERS_OVERFLOW") return nodeFetch(url, init);
      throw e;
    }
  };
}

function errorCode(e: unknown): string | undefined {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.cause?.code ?? err?.code;
}

const BIG_HEADER_BYTES = 512 * 1024;

const pinnedAgents = new WeakMap<LookupFunction, { http: import("node:http").Agent; https: import("node:https").Agent }>();

/**
 * A minimal fetch over node:http(s). It tolerates large response headers, never follows redirects, decompresses
 * gzip, deflate and brotli bodies as fetch does, and can take its own DNS lookup so the socket connects to an
 * address that was checked. Exported for tests.
 */
export async function nodeFetch(url: string, init?: RequestInit, opts: { lookup?: LookupFunction } = {}): Promise<Response> {
  const [{ request: httpRequest, Agent: HttpAgent }, { request: httpsRequest, Agent: HttpsAgent }, { Readable }, zlib] = await Promise.all([
    import("node:http"),
    import("node:https"),
    import("node:stream"),
    import("node:zlib"),
  ]);
  const u = new URL(url);
  const headers: Record<string, string> = { "accept-encoding": "gzip, deflate, br" };
  if (init?.headers) new Headers(init.headers).forEach((v, k) => (headers[k] = v));
  const method = init?.method ?? "GET";
  // A pinned lookup gets its own connection pool, so a kept-alive socket opened without the check is never reused.
  let agent: InstanceType<typeof HttpAgent> | undefined;
  if (opts.lookup) {
    let pair = pinnedAgents.get(opts.lookup);
    if (!pair) {
      pair = { http: new HttpAgent({ keepAlive: true, lookup: opts.lookup }), https: new HttpsAgent({ keepAlive: true, lookup: opts.lookup }) };
      pinnedAgents.set(opts.lookup, pair);
    }
    agent = u.protocol === "https:" ? pair.https : pair.http;
  }
  return new Promise<Response>((resolve, reject) => {
    const req = (u.protocol === "https:" ? httpsRequest : httpRequest)(
      u,
      { method, headers, maxHeaderSize: BIG_HEADER_BYTES, ...(agent ? { agent, lookup: opts.lookup } : {}) },
      (res) => {
        const h = new Headers();
        for (const [k, v] of Object.entries(res.headers)) {
          if (v === undefined) continue;
          if (Array.isArray(v)) for (const x of v) h.append(k, x);
          else h.set(k, v);
        }
        const status = res.statusCode ?? 0;
        if (status < 200 || status > 599) {
          res.destroy();
          reject(new Error(`unexpected status ${status}`));
          return;
        }
        if (status === 204 || status === 304 || method === "HEAD") {
          res.resume();
          resolve(new Response(null, { status, statusText: res.statusMessage ?? "", headers: h }));
          return;
        }
        const encoding = (res.headers["content-encoding"] ?? "").toString().trim().toLowerCase();
        const decoder =
          encoding === "gzip" || encoding === "x-gzip"
            ? zlib.createGunzip()
            : encoding === "deflate"
              ? zlib.createInflate()
              : encoding === "br"
                ? zlib.createBrotliDecompress()
                : null;
        const stream = decoder ? res.pipe(decoder) : res;
        if (decoder) res.on("error", (err) => decoder.destroy(err));
        const body = Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;
        resolve(new Response(body, { status, statusText: res.statusMessage ?? "", headers: h }));
      },
    );
    req.on("error", reject);
    const signal = init?.signal;
    if (signal) {
      if (signal.aborted) req.destroy(abortError());
      else signal.addEventListener("abort", () => req.destroy(abortError()), { once: true });
    }
    req.end();
  });
}

function abortError(): Error {
  const e = new Error("This operation was aborted");
  e.name = "AbortError";
  return e;
}

/**
 * Patterns that look like credentials. Used to scrub anything we write to disk or print.
 * Tuned on real sites: a URL slug such as /keegan-michael-key-interview/ or a JSON map entry
 * "…/api-token": 200 must survive, and the output must stay valid JSON.
 */
const SECRET_PATTERNS: RegExp[] = [
  // prefixed opaque tokens: sk_live_…, ghp_…, key_…; the tail has no hyphens and at least one digit
  /\b(sk|pk|rk|key|token|api[_-]?key|secret|bearer)[_-](?=[A-Za-z0-9_]*\d)[A-Za-z0-9_]{16,}\b/g,
  // key: value / key=value, where the value is credential-shaped: 8+ chars, at least one digit, not a number
  /\b(api[_-]?key|token|secret|password|authorization)(["']?\s*[:=]\s*["']?)(?=[A-Za-z0-9_\-.]*\d)(?![0-9.]+(?:[^A-Za-z0-9_\-.]|$))([A-Za-z0-9_\-.]{8,})/gi,
  // query strings: ?key=…&token=…
  /([?&](api[_-]?key|key|token|access_token|auth)=)([^&\s"']+)/gi,
  // Authorization: Bearer <token>
  /(\bbearer\s+)([A-Za-z0-9_\-.=]{16,})/gi,
];

/** Replace anything that looks like a credential with [redacted]. Safe to call on any string before logging or saving. */
export function redact(text: string): string {
  let out = text;
  out = out.replace(SECRET_PATTERNS[1], (_m, k: string, sep: string) => `${k}${sep}[redacted]`);
  out = out.replace(SECRET_PATTERNS[2], (_m, pre: string) => `${pre}[redacted]`);
  out = out.replace(SECRET_PATTERNS[3], (_m, pre: string) => `${pre}[redacted]`);
  out = out.replace(SECRET_PATTERNS[0], "[redacted]");
  return out;
}

/** Names of environment variables ShipSEO reads keys from. Values are never logged. */
export const KEY_ENV_VARS = [
  "SHIPSEO_PAGESPEED_KEY",
  "SHIPSEO_CRUX_KEY",
  "SHIPSEO_GSC_TOKEN",
  "SHIPSEO_GSC_CREDENTIALS",
  "SHIPSEO_DATAFORSEO_LOGIN",
  "SHIPSEO_DATAFORSEO_PASSWORD",
  "SHIPSEO_HAIMAKER_KEY",
  "SHIPSEO_FIRECRAWL_KEY",
] as const;

/** Scrub known key values out of a string, even if they do not look like keys. */
export function redactKnownKeys(text: string, env: NodeJS.ProcessEnv = process.env): string {
  let out = text;
  for (const name of KEY_ENV_VARS) {
    const v = env[name];
    if (v && v.length >= 6) out = out.split(v).join("[redacted]");
  }
  return out;
}
