import type { PageData, SiteContext } from "./types.js";

/**
 * Website builders and CMSs that get their own plain-English fix steps. Most small businesses, trades and
 * individuals are on one of these, edit their site in a browser and never see the HTML.
 */
export type Platform = "wix" | "squarespace" | "wordpress" | "shopify" | "webflow" | "godaddy" | "other";

export const PLATFORMS: { id: Platform; label: string; hosted: boolean }[] = [
  { id: "wix", label: "Wix", hosted: true },
  { id: "squarespace", label: "Squarespace", hosted: true },
  { id: "wordpress", label: "WordPress", hosted: false },
  { id: "shopify", label: "Shopify", hosted: true },
  { id: "webflow", label: "Webflow", hosted: true },
  { id: "godaddy", label: "GoDaddy Website Builder", hosted: true },
  { id: "other", label: "Something else, or hand-built", hosted: false },
];

export function platformLabel(p: Platform | null | undefined): string {
  return PLATFORMS.find((x) => x.id === p)?.label ?? "your website builder";
}

export function isPlatform(v: unknown): v is Platform {
  return typeof v === "string" && PLATFORMS.some((p) => p.id === v);
}

/**
 * Best guess from one page's HTML. Builders leave fingerprints in their asset hosts and generator tags;
 * a WordPress page builder (Elementor, Divi) often writes its own generator tag, so markers win over the generator.
 */
export function detectPlatform(html: string, generator: string | null): Platform | null {
  const g = (generator ?? "").toLowerCase();
  if (/static\.wixstatic\.com|static\.parastorage\.com|wix\.com website builder/i.test(html) || g.startsWith("wix")) return "wix";
  if (/static1\.squarespace\.com|assets\.squarespace\.com|<!-- this is squarespace\. -->/i.test(html) || g.includes("squarespace")) return "squarespace";
  if (/cdn\.shopify\.com|shopify\.theme|myshopify\.com/i.test(html) || g.includes("shopify")) return "shopify";
  if (/\/wp-content\/|\/wp-includes\/|wp-json/i.test(html) || /^(wordpress|woocommerce|elementor|divi|yoast)/.test(g)) return "wordpress";
  if (/data-wf-page|data-wf-site|assets\.website-files\.com|webflow\.com/i.test(html) || g.includes("webflow")) return "webflow";
  if (/img1\.wsimg\.com|godaddy website builder|websites\.godaddy\.com/i.test(html) || g.includes("go daddy") || g.includes("godaddy")) return "godaddy";
  return null;
}

/** The WordPress SEO plugin in use, so steps can name the right box to fill in. */
export function detectSeoPlugin(html: string): string | null {
  if (/yoast seo plugin|yoast-schema-graph/i.test(html)) return "Yoast SEO";
  if (/rank math|rank-math/i.test(html)) return "Rank Math";
  if (/all in one seo|aioseo/i.test(html)) return "All in One SEO";
  if (/seopress/i.test(html)) return "SEOPress";
  return null;
}

/** The site's platform: the home page's guess, or the most common guess across the crawl. */
export function sitePlatform(ctx: SiteContext): { platform: Platform | null; seoPlugin: string | null } {
  const pages = ctx.pages.filter((p) => p.status === 200);
  const home = pages.find((p) => {
    try {
      return new URL(p.url).pathname === "/" || p.url.replace(/\/$/, "") === ctx.origin;
    } catch {
      return false;
    }
  });
  const pick = <K extends "platform" | "seoPlugin">(k: K): PageData[K] | null => {
    if (home?.[k]) return home[k];
    const counts = new Map<string, number>();
    for (const p of pages) if (p[k]) counts.set(p[k] as string, (counts.get(p[k] as string) ?? 0) + 1);
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    return (best?.[0] as PageData[K]) ?? null;
  };
  return { platform: (pick("platform") as Platform | null) ?? null, seoPlugin: (pick("seoPlugin") as string | null) ?? null };
}
