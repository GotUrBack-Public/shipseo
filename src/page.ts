import * as cheerio from "cheerio";
import { detectPlatform, detectSeoPlugin } from "./platform.js";
import type { JsonLdBlock, PageData } from "./types.js";

export function normaliseUrl(href: string, base: string): string | null {
  try {
    const u = new URL(href, base);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

export function sameSite(url: string, origin: string): boolean {
  try {
    const a = new URL(url);
    const b = new URL(origin);
    const strip = (h: string) => h.replace(/^www\./, "");
    return strip(a.hostname) === strip(b.hostname) && a.port === b.port;
  } catch {
    return false;
  }
}

const ASSET_RE = /\.(png|jpe?g|gif|webp|svg|ico|css|js|mjs|json|xml|pdf|zip|mp4|mp3|woff2?|ttf|eot|txt)(\?.*)?$/i;

export function looksLikeAsset(url: string): boolean {
  try {
    return ASSET_RE.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

export function parsePage(html: string, finalUrl: string): Omit<
  PageData,
  "url" | "requestedUrl" | "status" | "redirectChain" | "contentType" | "fetchMs" | "xRobotsTag" | "inSitemap" | "htmlBytes"
> {
  const $ = cheerio.load(html);

  const text = (sel: string) => {
    const t = $(sel).first().text().trim();
    return t.length ? t : null;
  };
  const attr = (sel: string, name: string) => {
    const v = $(sel).first().attr(name);
    return v !== undefined && v.trim().length ? v.trim() : null;
  };

  const jsonLd: JsonLdBlock[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).text().trim();
    try {
      jsonLd.push({ raw, parsed: JSON.parse(raw) });
    } catch (e) {
      jsonLd.push({ raw, parsed: null, error: (e as Error).message });
    }
  });

  const internal = new Set<string>();
  let external = 0;
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    if (/^(mailto:|tel:|javascript:|#)/i.test(href)) return;
    const abs = normaliseUrl(href, finalUrl);
    if (!abs) return;
    // Cloudflare email obfuscation and similar edge endpoints are not pages.
    if (/\/cdn-cgi\//.test(abs)) return;
    if (sameSite(abs, finalUrl)) internal.add(abs);
    else external++;
  });

  const missingAlt: string[] = [];
  const missingDimensions: string[] = [];
  let imagesTotal = 0;
  $("img").each((_, el) => {
    imagesTotal++;
    const src = $(el).attr("src") ?? $(el).attr("data-src") ?? "(no src)";
    const alt = $(el).attr("alt");
    if (alt === undefined) missingAlt.push(src);
    const style = $(el).attr("style") ?? "";
    const sized = ($(el).attr("width") && $(el).attr("height")) || /aspect-ratio|height\s*:/.test(style);
    if (!sized && !/^data:/.test(src)) missingDimensions.push(src);
  });

  const hreflang: { lang: string; href: string }[] = [];
  $('link[rel="alternate"][hreflang]').each((_, el) => {
    const lang = ($(el).attr("hreflang") ?? "").trim();
    const abs = normaliseUrl($(el).attr("href") ?? "", finalUrl);
    if (lang && abs) hreflang.push({ lang: lang.toLowerCase(), href: abs });
  });

  const generator = attr('meta[name="generator" i]', "content");
  const framework =
    generator?.split(/\s|\//)[0] ??
    (html.includes("/_next/") ? "Next.js" : null) ??
    (/<astro-island|astro-slot|data-astro-/.test(html) ? "Astro" : null) ??
    (/data-sveltekit|__sveltekit/.test(html) ? "SvelteKit" : null) ??
    (/__nuxt|_nuxt\//.test(html) ? "Nuxt" : null) ??
    // Asset URLs only: an article that mentions wp-content/ in its text is not a WordPress site.
    (/(?:src|href)\s*=\s*["'][^"']*\/wp-(?:content|includes)\//i.test(html) ? "WordPress" : null) ??
    (/___gatsby|\/page-data\//.test(html) ? "Gatsby" : null) ??
    (/cdn\.shopify\.com/.test(html) ? "Shopify" : null) ??
    (/static\.wixstatic\.com/.test(html) ? "Wix" : null) ??
    (/squarespace\.com/.test(html) ? "Squarespace" : null) ??
    (/webflow\.com|data-wf-page/.test(html) ? "Webflow" : null);

  const platform = detectPlatform(html, generator);
  const seoPlugin = platform === "wordpress" ? detectSeoPlugin(html) : null;

  $("script, style, noscript, template, svg").remove();
  const bodyText = ($("main").length ? $("main") : $("body")).text().replace(/\s+/g, " ").trim();
  const wordCount = bodyText ? bodyText.split(" ").length : 0;

  return {
    title: text("head > title") ?? text("title"),
    description: attr('meta[name="description" i]', "content"),
    subheadings: $("h2, h3").length,
    h1s: $("h1")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get(),
    canonical: attr('link[rel="canonical" i]', "href"),
    canonicalRaw: attr('link[rel="canonical" i]', "href"),
    robotsMeta: attr('meta[name="robots" i]', "content") ?? attr('meta[name="googlebot" i]', "content"),
    googlebotMeta: attr('meta[name="googlebot" i]', "content"),
    lang: attr("html", "lang"),
    viewport: attr('meta[name="viewport" i]', "content"),
    og: {
      title: attr('meta[property="og:title" i]', "content"),
      description: attr('meta[property="og:description" i]', "content"),
      image: attr('meta[property="og:image" i]', "content"),
    },
    jsonLd,
    internalLinks: [...internal],
    externalLinkCount: external,
    imagesTotal,
    imagesMissingAlt: missingAlt,
    imagesMissingDimensions: missingDimensions,
    hreflang,
    wordCount,
    generator,
    framework,
    platform,
    seoPlugin,
  };
}
