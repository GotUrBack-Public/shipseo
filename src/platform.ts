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
/** URLs in src, href, content and srcset attributes, parsed. Text that merely mentions a host is ignored. */
function attributeUrls(html: string): URL[] {
  const out: URL[] = [];
  const re = /\s(?:src|href|content|srcset|data-src|data-image)\s*=\s*["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 3000) {
    const first = m[1].trim().split(/\s+/)[0];
    if (!first || !/^(https?:)?\/\/|^\//i.test(first)) continue;
    try {
      out.push(new URL(first, "https://relative.invalid/"));
    } catch {
      /* not a URL */
    }
  }
  return out;
}

/** True when host is domain or a subdomain of it, compared as whole labels. */
const hostIs = (host: string, domain: string) => host === domain || host.endsWith("." + domain);

export function detectPlatform(html: string, generator: string | null): Platform | null {
  const g = (generator ?? "").toLowerCase();
  // Fingerprints are the hosts and paths of the page's own assets. An article that mentions wp-content/
  // or a Wix image address in its text does not make the site WordPress or Wix.
  const urls = attributeUrls(html);
  const anyHost = (...domains: string[]) => urls.some((u) => domains.some((d) => hostIs(u.hostname.toLowerCase(), d)));
  const anyPath = (...parts: string[]) => urls.some((u) => parts.some((p) => u.pathname.includes(p)));
  if (g.startsWith("wix") || anyHost("wixstatic.com", "parastorage.com")) return "wix";
  if (g.includes("squarespace") || anyHost("static1.squarespace.com", "assets.squarespace.com", "squarespace-cdn.com") || html.includes("<!-- This is Squarespace. -->")) return "squarespace";
  if (g.includes("shopify") || anyHost("cdn.shopify.com", "myshopify.com")) return "shopify";
  if (/^(wordpress|woocommerce|elementor|divi|yoast)/.test(g) || anyPath("/wp-content/", "/wp-includes/", "/wp-json/")) return "wordpress";
  if (g.includes("webflow") || /\sdata-wf-(?:page|site)=/i.test(html) || anyHost("website-files.com")) return "webflow";
  if (g.includes("go daddy") || g.includes("godaddy") || anyHost("wsimg.com")) return "godaddy";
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
