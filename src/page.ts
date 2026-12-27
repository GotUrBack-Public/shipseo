import * as cheerio from "cheerio";
import { limitHtml } from "./html-limits.js";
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

/** Google Maps and Business Profile addresses, as links or embedded maps. */
const MAPS_LINK = /^(?:https?:)?\/\/(?:(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps|g\.page|business\.google\.com|share\.google|g\.co\/kgs)/i;
/** UK numbers (01, 02, 03, 07, 08, +44) with the usual spacing. Other countries are matched only in +CC form. */
const PHONE = /(?:\+44\s?(?:\(0\)\s?)?|\b0)(?:1\d{2,4}|2\d|3\d{2}|7\d{3}|8\d{2})[\s-]?\d{3,4}[\s-]?\d{3,4}\b|\+(?!44)[1-9]\d{0,2}[\s-]?\(?\d{1,4}\)?(?:[\s-]?\d{2,4}){2,4}\b/g;
/** A full UK postcode, as written on a page. */
const POSTCODE = /\b(?:GIR ?0AA|[A-PR-UWYZ](?:\d[\dA-HJKPSTUW]?|[A-HK-Y]\d[\dABEHMNPRV-Y]?) ?\d[ABD-HJLNP-UW-Z]{2})\b/g;
const DAY = "(?:mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)";
// "Avoid exercise for 24 hours" is aftercare, not opening hours: only "open 24 hours" and "24/7" count.
const HOURS = new RegExp(`\\b${DAY}\\b[^.\\d]{0,30}\\d{1,2}(?:[:.]\\d{2})?\\s?(?:am|pm)?\\s?(?:-|–|to)\\s?\\d{1,2}|\\b(?:hours|open(?: today| now)?)\\b[^.\\d]{0,15}\\d{1,2}[:.]\\d{2}\\s?(?:am|pm)?\\s?(?:-|–|to)\\s?\\d{1,2}|opening (?:hours|times)|business hours|open (?:daily|7 days|24 hours)|\\b24\\s?\\/\\s?7\\b`, "i");
/** Builder placeholder text left on a live page. */
const PLACEHOLDER = /\blorem ipsum\b|double-click (?:here )?to edit|click here to (?:add|edit) (?:your own )?text|this is a paragraph\. click|add your text here|your (?:business|company) name here/i;

/** What a local customer looks for on a page: a phone number, an address, opening hours, a way to tap to call and a map. */
export function readLocal(
  text: string,
  tel: boolean,
  mapsLink: boolean,
  siteName: string | null,
  telNumbers: string[] = [],
  telPlaceholder = false,
): NonNullable<PageData["local"]> {
  const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.trim()))].slice(0, 5);
  // Numbers labelled Tel, Call or Phone come first: the business line, not a mobile in a staff bio.
  const found = [...text.matchAll(PHONE)].map((m) => ({ n: m[0], labelled: /\b(?:tel|telephone|call(?: us)?|phone|landline)\b[^\d]{0,12}$/i.test(text.slice(Math.max(0, m.index! - 20), m.index)) }));
  found.sort((a, b) => Number(b.labelled) - Number(a.labelled));
  return {
    phones: uniq([...telNumbers, ...found.map((x) => x.n)]),
    postcodes: uniq(text.match(POSTCODE) ?? []),
    hours: HOURS.test(text),
    tel,
    mapsLink,
    lorem: PLACEHOLDER.test(text),
    ...(telPlaceholder ? { telPlaceholder } : {}),
    siteName,
  };
}

export function parsePage(html: string, finalUrl: string): Omit<
  PageData,
  "url" | "requestedUrl" | "status" | "redirectChain" | "contentType" | "fetchMs" | "xRobotsTag" | "inSitemap" | "htmlBytes"
> {
  // Untrusted HTML: cut off pathological nesting or element counts before the parser sees it.
  const { html: safeHtml, limited } = limitHtml(html);
  const $ = cheerio.load(safeHtml);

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

  // Selling signals, read before scripts go: a clickable buy, book or quote action, and a price in the visible text.
  // The control's whole label must be a short action ("Add to basket", "Book now"), so a headline link such as "how to book a payload" is not one.
  const BUY = /^(add to (cart|basket|bag)|buy( it)? now|buy|order( now)?|book( now| online| a \w+| an \w+| your \w+)?|get a quote|request a quote|get a free quote|checkout|reserve( now)?)$/i;
  const buy = $("a, button, input[type=submit], input[type=button]")
    .toArray()
    .some((el) => BUY.test(($(el).text() || $(el).attr("value") || $(el).attr("aria-label") || "").replace(/\s+/g, " ").trim().replace(/[.!→›»]+$/, "").trim()));
  // Local business signals, read before scripts go: a tap-to-call link, and a link or embed to the business's Google listing.
  const telHrefs = $('a[href^="tel:" i]')
    .toArray()
    .map((el) => decodeURIComponent(($(el).attr("href") ?? "").slice(4)).trim());
  // A builder's placeholder (tel:+10000000000) is not a way to call anyone.
  const telPlaceholder = telHrefs.some((t) => /^\+?1?0{9,}$/.test(t.replace(/[\s().-]/g, "")));
  const telNumbers = telHrefs.filter((t) => t.replace(/\D/g, "").length >= 9 && !/^\+?1?0{9,}$/.test(t.replace(/[\s().-]/g, "")));
  const tel = telNumbers.length > 0;
  // Builder map widgets (Wix, Squarespace, GoDaddy) are drawn by scripts, so look for the Maps API they load as well as plain links and iframes.
  const mapsLink =
    $("a[href], iframe[src]")
      .toArray()
      .some((el) => MAPS_LINK.test($(el).attr("href") ?? $(el).attr("src") ?? "")) ||
    /maps\.googleapis\.com|maps\.gstatic\.com|wix-google-map|wixapps\.net\/[^"']*map|sqs-block-map|"googleMap"|google-map|map-block|CONTACT_MAP_REND/i.test(html) ||
    $("a, button")
      .toArray()
      .some((el) => /\bget directions\b/i.test($(el).text()));
  $("script, style, noscript, template, svg").remove();
  // Text only the builder's editor shows (Squarespace's "Double-click to edit" status lines), and anything marked hidden.
  $('.sqs-blockStatus, [hidden], [aria-hidden="true"], [style*="display:none"], [style*="display: none"]').remove();
  const bodyText = ($("main").length ? $("main") : $("body")).text().replace(/\s+/g, " ").trim();
  // Phone numbers, addresses and opening hours usually sit in the header or footer, outside <main>. Text nodes
  // are joined with spaces: builders put the postcode and the next line in neighbouring elements ("NorfolkNR8 6AF").
  const parts: string[] = [];
  $("body").find("*").addBack().contents().each((_, n) => {
    if (n.type === "text") parts.push((n as unknown as { data: string }).data);
  });
  const pageText = parts.join(" ").replace(/\s+/g, " ").trim();
  const local = readLocal(pageText, tel, mapsLink, attr('meta[property="og:site_name" i]', "content"), telNumbers, telPlaceholder);
  const wordCount = bodyText ? bodyText.split(" ").length : 0;
  const price = /(?:[£$€]\s?\d[\d,]*(?:\.\d{2})?|\b\d[\d,]*(?:\.\d{2})?\s?(?:GBP|USD|EUR)\b)/.test(bodyText);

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
    ...(limited ? { parseLimited: limited } : {}),
    wordCount,
    commerce: { price, buy },
    local,
    generator,
    framework,
    platform,
    seoPlugin,
  };
}
