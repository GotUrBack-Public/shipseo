import type { Check, Finding } from "../types.js";
import { htmlPages, pageFinding, trimUrl } from "./helpers.js";

// language, optional ISO 15924 script (Hans, Hant, Latn, Cyrl), optional ISO 3166 region or UN M.49 area: zh-Hans, zh-Hant-TW, sr-Latn-RS, es-419
const LANG_RE = /^(x-default|[a-z]{2,3}(-[a-z]{4})?(-[a-z]{2}|-[0-9]{3})?)$/i;
/** Shaped like a region code but not one: the mistakes that show up in the wild. GB is the United Kingdom. */
// Not ISO 3166 countries, however often they appear: UK (use GB), EU, EN, UN, XX. LA is Laos and is fine.
const BAD_REGIONS = new Set(["UK", "EU", "EN", "UN", "XX"]);

function validCode(code: string): boolean {
  if (!LANG_RE.test(code)) return false;
  const region = code.split("-")[1];
  return !(region && BAD_REGIONS.has(region.toUpperCase()));
}

/**
 * Hreflang only works when every page in a language cluster lists every other page, including itself.
 * These checks only fire on sites that use hreflang at all.
 */
export const hreflangChecks: Check[] = [
  {
    id: "hreflang.invalid-code",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of htmlPages(ctx)) {
        const bad = p.hreflang.filter((h) => !validCode(h.lang)).map((h) => h.lang);
        if (!bad.length) continue;
        out.push(
          pageFinding(
            p,
            "hreflang.invalid-code",
            "medium",
            `hreflang value${bad.length > 1 ? "s" : ""} not a valid language or language-region code: ${[...new Set(bad)].join(", ")}`,
            { kind: "metadata", recipe: 'Use ISO 639-1 language codes with an optional ISO 3166-1 region, e.g. "en", "en-GB", "pt-BR", or "x-default". "en-UK" and "uk" are the usual mistakes.', safe: true },
            "Re-crawl: every hreflang value matches a valid code",
            { invalid: [...new Set(bad)] },
          ),
        );
      }
      return out;
    },
  },
  {
    id: "hreflang.no-self",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.hreflang.length > 0 && !p.hreflang.some((h) => trimUrl(h.href) === trimUrl(p.url)))
        .map((p) =>
          pageFinding(
            p,
            "hreflang.no-self",
            // Google's rule is that each page lists itself as well as every other version; without it the set can be ignored.
            "high",
            `Page lists ${p.hreflang.length} hreflang alternates but not itself, so search engines may ignore the whole set`,
            { kind: "metadata", recipe: "Every page in a hreflang set must include a self-referencing entry. Add this page's own URL with its own language code to its alternates.", safe: true },
            "Re-crawl: the page's hreflang set includes its own URL",
            { alternates: p.hreflang.slice(0, 20) },
          ),
        );
    },
  },
  {
    id: "hreflang.not-reciprocal",
    run(ctx) {
      const pages = htmlPages(ctx);
      const byUrl = new Map(pages.map((p) => [trimUrl(p.url), p]));
      const out: Finding[] = [];
      for (const p of pages) {
        if (!p.hreflang.length) continue;
        const missing: { lang: string; href: string }[] = [];
        for (const h of p.hreflang) {
          const target = byUrl.get(trimUrl(h.href));
          if (!target) continue; // not crawled; cannot judge
          if (!target.hreflang.some((t) => trimUrl(t.href) === trimUrl(p.url))) missing.push(h);
        }
        if (!missing.length) continue;
        out.push(
          pageFinding(
            p,
            "hreflang.not-reciprocal",
            "high",
            `${missing.length} alternate${missing.length > 1 ? "s do" : " does"} not link back, e.g. ${missing[0].href} (${missing[0].lang}). Google ignores one-way hreflang.`,
            { kind: "metadata", recipe: "Generate hreflang from one shared mapping so every page in the set lists every other page, in both directions. Fix the template, not individual pages.", safe: true },
            "Re-crawl: every alternate of this page lists this page in return",
            { missing: missing.slice(0, 20) },
          ),
        );
      }
      return out;
    },
  },
  {
    id: "hreflang.target-not-200",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of htmlPages(ctx)) {
        const dead = p.hreflang.filter((h) => {
          const s = ctx.linkStatus[h.href] ?? ctx.linkStatus[trimUrl(h.href)];
          return s !== undefined && s !== 200;
        });
        if (!dead.length) continue;
        out.push(
          pageFinding(
            p,
            "hreflang.target-not-200",
            "high",
            `${dead.length} hreflang alternate${dead.length > 1 ? "s return" : " returns"} non-200, e.g. ${dead[0].href} (${ctx.linkStatus[dead[0].href] ?? ctx.linkStatus[trimUrl(dead[0].href)]})`,
            { kind: "metadata", recipe: "Point each alternate at a live, indexable URL (200, self-canonical). Remove alternates for languages that no longer exist.", safe: true },
            "Re-crawl: every hreflang alternate returns 200",
            { dead: dead.slice(0, 20) },
          ),
        );
      }
      return out;
    },
  },
];
