import type { Check, SiteContext } from "../types.js";
import { finding, pageFinding, htmlPages, trimUrl, isPagination } from "./helpers.js";

/**
 * Whether the site gives search engines more than one URL for the same page: query-string or tracking variants
 * among the crawled pages and links, an http or www copy that answers 200 instead of redirecting, or two pages
 * with the same title. A missing canonical only matters much when one of these is true.
 */
export function duplicateRisk(ctx: SiteContext): string | null {
  const pages = htmlPages(ctx);
  const withQuery = (u: string) => {
    try {
      const q = new URL(u);
      return q.search.length > 1 && !isPagination(u);
    } catch {
      return false;
    }
  };
  const q = pages.find((p) => withQuery(p.url) || withQuery(p.requestedUrl)) ?? pages.find((p) => p.internalLinks.some(withQuery));
  if (q) return "the site links to URLs with query strings";
  const origin = trimUrl(ctx.origin);
  if (ctx.originVariants.some((v) => v.status === 200 && v.hops === 0 && trimUrl(v.finalUrl) !== origin)) return "an http or www copy of the site answers without redirecting";
  const titles = new Map<string, number>();
  for (const p of pages) if (p.title) titles.set(p.title.trim().toLowerCase(), (titles.get(p.title.trim().toLowerCase()) ?? 0) + 1);
  if ([...titles.values()].some((n) => n > 1)) return "some pages share a title, which often means duplicate pages";
  return null;
}

export const canonicalChecks: Check[] = [
  {
    id: "canonical.missing",
    run(ctx) {
      const missing = htmlPages(ctx).filter((p) => !p.canonical);
      if (!missing.length) return [];
      // Severity by context: with no duplicate or parameter URLs in sight, Google picks the obvious URL anyway.
      const risk = duplicateRisk(ctx);
      return missing.map((p) =>
          pageFinding(
            p,
            "canonical.missing",
            risk ? "medium" : "low",
            risk ? `No rel=canonical link, and ${risk}` : "No rel=canonical link (low risk: no duplicate or parameter URLs were found)",
            { kind: "metadata", recipe: `Add <link rel="canonical" href="${p.url}"> (absolute, self-referencing).`, safe: true },
            "Re-crawl: canonical present and absolute",
            { duplicateRisk: risk },
          ),
        );
    },
  },
  {
    id: "canonical.relative",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.canonicalRaw && !/^https?:\/\//i.test(p.canonicalRaw))
        .map((p) =>
          pageFinding(
            p,
            "canonical.relative",
            "low",
            `Canonical is not absolute: ${p.canonicalRaw}`,
            { kind: "metadata", recipe: "Use the full absolute URL including scheme and host.", safe: true },
            "Re-crawl: canonical starts with https://",
          ),
        );
    },
  },
  {
    id: "canonical.mismatch",
    run(ctx) {
      const pages = htmlPages(ctx);
      const byUrl = new Map(pages.map((p) => [trimUrl(p.url), p]));
      const out = [];
      for (const p of pages) {
        if (!p.canonical) continue;
        if (trimUrl(p.canonical) === trimUrl(p.url)) continue;
        const target = byUrl.get(trimUrl(p.canonical));
        const targetStatus = ctx.linkStatus[p.canonical] ?? ctx.linkStatus[p.canonical.replace(/\/$/, "")];
        let problem: string | null = null;
        if (target && target.canonical && trimUrl(target.canonical) === trimUrl(p.url)) {
          problem = `Canonical points to ${p.canonical}, which canonicals back to this page (loop)`;
        } else if (targetStatus !== undefined && targetStatus !== 200) {
          problem = `Canonical points to ${p.canonical}, which returns ${targetStatus}`;
        } else if (p.inSitemap) {
          problem = `Page is in the sitemap but canonicals to ${p.canonical}`;
        }
        if (!problem) continue;
        out.push(
          pageFinding(
            p,
            "canonical.mismatch",
            "high",
            problem,
            {
              kind: "metadata",
              recipe: "Decide which URL is the real one. Make it self-canonical and 200, and make the other redirect to it or canonical to it (not both directions). Remove non-canonical URLs from the sitemap.",
              safe: false,
            },
            "Re-crawl: canonical target returns 200, self-canonicals, and sitemap only lists canonical URLs",
            { canonical: p.canonical, targetStatus: targetStatus ?? null, inSitemap: p.inSitemap },
          ),
        );
      }
      return out;
    },
  },
];
