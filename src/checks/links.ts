import type { Check, Finding, SiteContext } from "../types.js";
import { htmlPages, isHome, pageFinding, slugOf, trimUrl } from "./helpers.js";

export interface BrokenLink {
  url: string;
  status: number;
  /** Why it is broken, when the crawler can tell */
  cause?: "tracking-suffix" | "wrong-path" | "deleted";
  /** A live URL that is almost certainly what was meant */
  suggest?: string;
}

const TRACKING_SUFFIX = /\/@[^/]*\/?$/;

function liveIndex(ctx: SiteContext): { live: Set<string>; bySlug: Map<string, Set<string>> } {
  const live = new Set<string>();
  const bySlug = new Map<string, Set<string>>();
  const add = (u: string) => {
    live.add(trimUrl(u));
    const s = slugOf(u);
    if (!s) return;
    const set = bySlug.get(s) ?? new Set<string>();
    set.add(trimUrl(u));
    bySlug.set(s, set);
  };
  for (const p of ctx.pages) if (p.status === 200) add(p.url);
  for (const [u, s] of Object.entries(ctx.linkStatus)) if (s === 200) add(u);
  return { live, bySlug };
}

/** Classify a broken internal link using what the crawl already knows. */
export function explainBroken(url: string, status: number, idx: ReturnType<typeof liveIndex>): BrokenLink {
  const out: BrokenLink = { url, status };
  if (TRACKING_SUFFIX.test(url)) {
    const stripped = trimUrl(url.replace(TRACKING_SUFFIX, "/"));
    out.cause = "tracking-suffix";
    if (idx.live.has(stripped)) out.suggest = stripped + "/";
    return out;
  }
  const slug = slugOf(url);
  if (slug) {
    const matches = [...(idx.bySlug.get(slug) ?? [])].filter((m) => m !== trimUrl(url));
    if (matches.length === 1) {
      out.cause = "wrong-path";
      out.suggest = matches[0] + "/";
      return out;
    }
  }
  if (status === 404 || status === 410) out.cause = "deleted";
  return out;
}

export const linkChecks: Check[] = [
  {
    id: "links.broken-internal",
    run(ctx) {
      const idx = liveIndex(ctx);
      // A dead link in a shared menu, header or footer appears on every page. Pages with exactly the same broken
      // links are one fix in one template, so they become one finding (on the home page when it is one of them)
      // that lists the other pages in data.pages.
      const groups = new Map<string, { page: (typeof ctx.pages)[number]; broken: BrokenLink[]; pages: string[] }>();
      const pages = [...htmlPages(ctx)].sort((a, b) => Number(isHome(b.url, ctx.origin)) - Number(isHome(a.url, ctx.origin)));
      for (const p of pages) {
        const broken = [...new Set(p.internalLinks)]
          .filter((l) => {
            const s = ctx.linkStatus[l];
            return s !== undefined && (s === 0 || s >= 400);
          })
          .map((l) => explainBroken(l, ctx.linkStatus[l], idx));
        if (!broken.length) continue;
        const sig = broken.map((b) => b.url).sort().join(" ");
        const g = groups.get(sig);
        if (g) g.pages.push(p.url);
        else groups.set(sig, { page: p, broken, pages: [p.url] });
      }
      const out: Finding[] = [];
      for (const { page: p, broken, pages: on } of groups.values()) {
        const fixable = broken.filter((b) => b.suggest).length;
        const first = broken[0];
        const firstNote = first.suggest ? ` (${first.cause === "tracking-suffix" ? "tracking suffix" : "exists at"} ${first.suggest})` : "";
        const shared = on.length > 1 ? `; the same broken links are on ${on.length} crawled pages, so they are probably in a shared menu, header or footer: fix them once there` : "";
        out.push(
          pageFinding(
            p,
            "links.broken-internal",
            "high",
            `${broken.length} internal link${broken.length > 1 ? "s" : ""} return 4xx/5xx, e.g. ${first.url} (${first.status})${firstNote}${
              fixable ? `; ${fixable} of ${broken.length} have an obvious replacement` : ""
            }${shared}`,
            {
              kind: "links",
              recipe:
                "Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed. When `data.pages` lists more than one page, the links come from a shared template: fix the template.",
              safe: true,
            },
            "Re-crawl: every internal link on the page returns 200 (or a single 301 to a 200)",
            { broken: broken.slice(0, 30), total: broken.length, fixable, pages: on.slice(0, 30), pagesTotal: on.length },
          ),
        );
      }
      return out;
    },
  },
  {
    id: "links.redirected-internal",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of htmlPages(ctx)) {
        const redirected = p.internalLinks
          .filter((l) => ctx.linkFinal[l] && trimUrl(ctx.linkFinal[l]) !== trimUrl(l) && (ctx.linkStatus[l] ?? 0) === 200)
          .map((l) => ({ url: l, finalUrl: ctx.linkFinal[l] }));
        if (!redirected.length) continue;
        out.push(
          pageFinding(
            p,
            "links.redirected-internal",
            "low",
            `${redirected.length} internal link${redirected.length > 1 ? "s" : ""} go through a redirect, e.g. ${redirected[0].url} -> ${redirected[0].finalUrl}`,
            {
              kind: "links",
              recipe: "Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.",
              safe: true,
            },
            "Re-crawl: internal links on the page resolve with no redirect",
            { redirected: redirected.slice(0, 30), total: redirected.length },
          ),
        );
      }
      return out;
    },
  },
];
