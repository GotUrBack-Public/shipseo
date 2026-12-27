import type { Finding, Fix, PageData, Severity, SiteContext } from "../types.js";

export function finding(
  id: string,
  severity: Severity,
  url: string,
  evidence: string,
  fix: Fix,
  verify: string,
  data?: Record<string, unknown>,
): Finding {
  return { id, severity, url, evidence, fix, verify, ...(data ? { data } : {}) };
}

/** A finding about a specific page: carries the page's noindex state so agents can filter in one pass. */
export function pageFinding(
  p: PageData,
  id: string,
  severity: Severity,
  evidence: string,
  fix: Fix,
  verify: string,
  data?: Record<string, unknown>,
): Finding {
  const f = finding(id, severity, p.url, evidence, fix, verify, data);
  if (hasNoindex(p)) f.noindex = true;
  return f;
}

/** Pages that returned HTML with a 200 and were not just redirect records. */
export function htmlPages(ctx: SiteContext): PageData[] {
  const seen = new Set<string>();
  return ctx.pages.filter((p) => {
    if (p.status !== 200 || !/html/i.test(p.contentType)) return false;
    const key = p.url.replace(/\/$/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * HTML pages that are meant to rank: no noindex, and not a copy whose canonical names another crawled,
 * self-canonical page (a ?utm_ variant, say): Google indexes the target, which is in this set already.
 * Canonical loops and canonicals to uncrawled URLs stay in. Title, description and content checks use this set.
 */
export function indexablePages(ctx: SiteContext): PageData[] {
  const html = htmlPages(ctx);
  const selfCanonical = new Set(html.filter((p) => !p.canonical || trimUrl(p.canonical) === trimUrl(p.url)).map((p) => trimUrl(p.url)));
  return html.filter((p) => !hasNoindex(p) && (selfCanonical.has(trimUrl(p.url)) || !selfCanonical.has(trimUrl(p.canonical!))));
}

export function isHome(url: string, origin: string): boolean {
  try {
    const u = new URL(url);
    return u.origin.replace("://www.", "://") === origin.replace("://www.", "://") && (u.pathname === "/" || u.pathname === "") && !u.search;
  } catch {
    return false;
  }
}

/** True when a robots value carries noindex or none (none means noindex, nofollow). */
export function saysNoindex(v: string | null | undefined): boolean {
  return /\b(noindex|none)\b/i.test(v ?? "");
}

/** Google follows the strictest signal: the robots meta tag, the googlebot meta tag or the X-Robots-Tag header. */
export function hasNoindex(p: PageData): boolean {
  return saysNoindex(p.robotsMeta) || saysNoindex(p.googlebotMeta) || saysNoindex(p.xRobotsTag);
}

/** /page/2/, /p/2, ?page=2, ?paged=2: deliberately kept out of sitemaps on most sites. */
export function isPagination(url: string): boolean {
  try {
    const u = new URL(url);
    return /\/(page|p|pages)\/\d+\/?$/i.test(u.pathname) || /[?&](page|paged|pg|p)=\d+/i.test(u.search);
  } catch {
    return false;
  }
}

export function trimUrl(u: string): string {
  return u.replace(/\/$/, "");
}

export function slugOf(url: string): string | null {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    const last = parts[parts.length - 1];
    return last ? last.toLowerCase().replace(/\.(html?|php)$/, "") : null;
  } catch {
    return null;
  }
}

export function groupBy<T>(items: T[], key: (t: T) => string | null): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    if (k === null) continue;
    const arr = m.get(k) ?? [];
    arr.push(it);
    m.set(k, arr);
  }
  return m;
}
