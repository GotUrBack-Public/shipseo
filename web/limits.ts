import { createHash, randomBytes } from "node:crypto";

/**
 * In-memory limits for the web checker. The service runs as a single instance, so memory is the right store:
 * nothing is written to disk and everything is forgotten when the instance stops.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export interface LimitConfig {
  perVisitorHour: number;
  perVisitorDay: number;
  globalDay: number;
  /** How long a finished report is reused for the same site, in ms */
  cacheMs: number;
}

export type Verdict = { ok: true } | { ok: false; reason: "visitor-hour" | "visitor-day" | "global-day"; retryAfterS: number };

/** Visitors are counted against a salted hash of their address. The salt lives only in memory and changes on restart. */
export class Limiter {
  private salt = randomBytes(32);
  private visitors = new Map<string, number[]>();
  private global: number[] = [];

  constructor(private readonly cfg: LimitConfig) {}

  visitorKey(ip: string): string {
    return createHash("sha256").update(this.salt).update(ip).digest("base64url").slice(0, 22);
  }

  /** May this visitor start a fresh crawl now? Does not count it; call take() once the crawl starts. */
  check(visitor: string, now = Date.now()): Verdict {
    const mine = (this.visitors.get(visitor) ?? []).filter((t) => t > now - DAY);
    const lastHour = mine.filter((t) => t > now - HOUR);
    if (lastHour.length >= this.cfg.perVisitorHour) return { ok: false, reason: "visitor-hour", retryAfterS: Math.ceil((lastHour[0] + HOUR - now) / 1000) };
    if (mine.length >= this.cfg.perVisitorDay) return { ok: false, reason: "visitor-day", retryAfterS: Math.ceil((mine[0] + DAY - now) / 1000) };
    this.global = this.global.filter((t) => t > now - DAY);
    if (this.global.length >= this.cfg.globalDay) return { ok: false, reason: "global-day", retryAfterS: Math.ceil((this.global[0] + DAY - now) / 1000) };
    return { ok: true };
  }

  take(visitor: string, now = Date.now()): void {
    const mine = (this.visitors.get(visitor) ?? []).filter((t) => t > now - DAY);
    mine.push(now);
    this.visitors.set(visitor, mine);
    this.global.push(now);
  }

  /** Drop visitors with nothing in the last day, so memory does not grow. */
  prune(now = Date.now()): void {
    for (const [k, ts] of this.visitors) {
      const keep = ts.filter((t) => t > now - DAY);
      if (keep.length) this.visitors.set(k, keep);
      else this.visitors.delete(k);
    }
    this.global = this.global.filter((t) => t > now - DAY);
  }
}

/** Finished reports by site, reused for cacheMs so the same site is crawled at most once in that window. */
export class ReportCache<T> {
  private entries = new Map<string, { at: number; value: T }>();
  constructor(private readonly ttlMs: number) {}

  get(key: string, now = Date.now()): { at: number; value: T } | undefined {
    const e = this.entries.get(key);
    if (!e) return undefined;
    if (now - e.at > this.ttlMs) {
      this.entries.delete(key);
      return undefined;
    }
    return e;
  }

  set(key: string, value: T, now = Date.now()): void {
    this.entries.set(key, { at: now, value });
  }

  prune(now = Date.now()): void {
    for (const [k, e] of this.entries) if (now - e.at > this.ttlMs) this.entries.delete(k);
  }
}
