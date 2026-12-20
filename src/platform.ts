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
  // Fingerprints count only inside an attribute value (src, href, content, data-*): an article that mentions
  // wp-content/ or a Wix image address in its text does not make the site WordPress or Wix.
  const attr = (re: string) => new RegExp(`=\\s*["'][^"']*(?:${re})`, "i").test(html);
  if (g.startsWith("wix") || attr("static\\.wixstatic\\.com|static\\.parastorage\\.com")) return "wix";
  if (g.includes("squarespace") || attr("static1\\.squarespace\\.com|assets\\.squarespace\\.com") || /<!-- this is squarespace\. -->/i.test(html)) return "squarespace";
  if (g.includes("shopify") || attr("cdn\\.shopify\\.com|\\.myshopify\\.com")) return "shopify";
  if (/^(wordpress|woocommerce|elementor|divi|yoast)/.test(g) || attr("/wp-(?:content|includes)/|/wp-json/")) return "wordpress";
  if (g.includes("webflow") || /\sdata-wf-(?:page|site)=/i.test(html) || attr("assets\\.website-files\\.com|cdn\\.prod\\.website-files\\.com")) return "webflow";
  if (g.includes("go daddy") || g.includes("godaddy") || attr("img1\\.wsimg\\.com")) return "godaddy";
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
