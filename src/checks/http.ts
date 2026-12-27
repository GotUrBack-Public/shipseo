import type { Check } from "../types.js";
import { finding, htmlPages, pageFinding } from "./helpers.js";

export const httpChecks: Check[] = [
  {
    id: "http.origin-redirect",
    run(ctx) {
      const trim = (u: string) => u.replace(/\/$/, "");
      const origin = trim(ctx.origin);
      // Where the home page itself ends up (a locale redirect to /en-US/, say) is the target, and its own hops are not the variant's fault.
      const homePage = ctx.pages.find((p) => trim(p.requestedUrl) === origin);
      const target = homePage && homePage.status === 200 ? trim(homePage.url) : origin;
      const homeHops = homePage?.redirectChain.length ?? 0;
      return ctx.originVariants
        .filter((v) => {
          const landsHome = trim(v.finalUrl) === target && v.status === 200;
          return !landsHome || v.hops - homeHops > 1;
        })
        .map((v) => {
          const extra = v.hops - homeHops;
          const problem = v.status === 0
            ? `does not respond (${v.error})`
            : trim(v.finalUrl) !== target
              ? `lands on ${v.finalUrl} (${v.status}) instead of ${target}/`
              : `takes ${v.hops} hops to reach ${target}/`;
          // http://www -> https://www -> https://apex is two hops on most of the web and costs almost nothing.
          const benign = v.status === 200 && trim(v.finalUrl) === target && extra === 2;
          return finding(
            "http.origin-redirect",
            v.status === 0 ? "high" : benign ? "low" : "medium",
            v.url,
            `${v.url} ${problem}`,
            {
              kind: "redirect",
              recipe: `Redirect ${v.url} straight to ${ctx.origin}/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.`,
              // Usually a CDN or host setting, not a repo change; leave it to the owner.
              safe: false,
            },
            "Re-crawl: each origin variant reaches the canonical origin in at most one hop",
            { status: v.status, hops: v.hops, finalUrl: v.finalUrl },
          );
        });
    },
  },
  {
    id: "http.not-200",
    run(ctx) {
      // One finding per dead page. The same page at http:// and https:// (or with and without www) is one page
      // to fix, so the copies are folded together and listed in data.variants, with the pages that link to it.
      const key = (u: string) => u.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "").toLowerCase();
      const preferred = new URL(ctx.origin).protocol;
      const groups = new Map<string, typeof ctx.pages>();
      for (const p of ctx.pages) {
        if (p.status === 200) continue;
        if (p.redirectChain.length && p.status >= 300 && p.status < 400) continue;
        const k = key(p.requestedUrl);
        const g = groups.get(k) ?? [];
        if (!g.some((x) => x.requestedUrl === p.requestedUrl)) g.push(p);
        groups.set(k, g);
      }
      const linkers = new Map<string, Set<string>>();
      for (const p of htmlPages(ctx))
        for (const l of p.internalLinks) {
          const k = key(l);
          if (!groups.has(k)) continue;
          const set = linkers.get(k) ?? new Set<string>();
          set.add(p.url);
          linkers.set(k, set);
        }
      const out = [];
      for (const [k, g] of groups) {
        const main = g.find((p) => p.requestedUrl.startsWith(preferred)) ?? g[0];
        const inSitemap = g.some((p) => p.inSitemap);
        const variants = g.map((p) => p.requestedUrl);
        const from = [...(linkers.get(k) ?? [])];
        const where = inSitemap ? "in the sitemap" : "linked internally";
        const also = variants.length > 1 ? ` (also answers at ${variants.filter((v) => v !== main.requestedUrl).join(", ")})` : "";
        const linked = from.length ? `; ${from.length} crawled page${from.length > 1 ? "s link" : " links"} to it` : "";
        out.push(
          finding(
            "http.not-200",
            inSitemap ? "critical" : "high",
            main.requestedUrl,
            `Returns ${main.status || "no response"}${main.error ? ` (${main.error})` : ""} and is ${where}${also}${linked}`,
            {
              kind: inSitemap ? "sitemap" : "links",
              recipe: inSitemap
                ? "Either restore the page or remove it from the sitemap. If it moved, add a 301 to the new URL and update the sitemap."
                : "Fix or remove the internal links pointing here (data.linkedFrom). If the page moved, add a 301.",
              safe: false,
            },
            "Re-crawl: URL returns 200, or is absent from the sitemap and no internal link points to it",
            { status: main.status, inSitemap, variants, linkedFrom: from.slice(0, 30), linkedFromTotal: from.length },
          ),
        );
      }
      return out;
    },
  },
  {
    id: "http.redirect-chain",
    run(ctx) {
      const out = [];
      for (const p of ctx.pages) {
        if (p.redirectChain.length < 2) continue;
        out.push(
          finding(
            "http.redirect-chain",
            "medium",
            p.requestedUrl,
            `${p.redirectChain.length} hops before reaching ${p.url}`,
            { kind: "redirect", recipe: `Point the first redirect straight at the final URL: ${p.requestedUrl} -> ${p.url}`, safe: true },
            "Re-crawl: at most one hop from the requested URL to the final URL",
            { chain: [...p.redirectChain, p.url] },
          ),
        );
      }
      return out;
    },
  },
  {
    id: "http.mixed-host",
    run(ctx) {
      const origin = new URL(ctx.origin);
      const canonicalHost = origin.host;
      const offenders = new Map<string, string[]>();
      for (const p of htmlPages(ctx)) {
        for (const l of p.internalLinks) {
          let u: URL;
          try {
            u = new URL(l);
          } catch {
            continue;
          }
          if (u.host !== canonicalHost || u.protocol !== origin.protocol) {
            const arr = offenders.get(p.url) ?? [];
            if (arr.length < 3) arr.push(l);
            offenders.set(p.url, arr);
          }
        }
      }
      return [...offenders.entries()].map(([url, examples]) =>
        finding(
          "http.mixed-host",
          "medium",
          url,
          `Internal links use a different host or scheme from ${ctx.origin}, e.g. ${examples[0]}`,
          { kind: "links", recipe: `Rewrite internal links to use ${ctx.origin} (or root-relative paths) so every link resolves without a redirect.`, safe: true },
          "Re-crawl: all internal links on the page share the site's scheme and host",
          { examples },
        ),
      );
    },
  },
];
