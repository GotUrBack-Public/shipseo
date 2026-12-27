import type { Check, Finding, PageData, SiteContext } from "../types.js";
import { isAllowed } from "../robots.js";
import { finding, hasNoindex, htmlPages, isHome, pageFinding } from "./helpers.js";
import { LOCAL_BUSINESS_TYPES } from "./schema-types.js";

/**
 * Checks for the sites most people actually run: a café, a salon, a roofer, a shop. Tested on twelve real
 * small business sites in December 2026 (docs/proof/small-business/). Everything here reads the server HTML
 * the crawl already fetched; nothing extra is requested.
 */

export const homeOf = (ctx: SiteContext): PageData | undefined => htmlPages(ctx).find((p) => isHome(p.url, ctx.origin)) ?? ctx.pages.find((p) => isHome(p.url, ctx.origin));

const typesOn = (p: PageData): string[] => {
  const out: string[] = [];
  const walk = (n: unknown) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!n || typeof n !== "object") return;
    const o = n as Record<string, unknown>;
    for (const t of [o["@type"]].flat()) if (typeof t === "string") out.push(t.replace(/^(?:https?:\/\/schema\.org\/|schema:)/i, ""));
    if (Array.isArray(o["@graph"])) walk(o["@graph"]);
  };
  p.jsonLd.forEach((b) => walk(b.parsed));
  return out;
};

/** Why the site looks like a local business, or null. A UK phone number or postcode on the page, or LocalBusiness markup. */
export function localSignals(ctx: SiteContext): { phones: string[]; postcodes: string[]; hours: boolean; tel: boolean; mapsLink: boolean; schema: boolean } | null {
  const pages = htmlPages(ctx);
  const phones = new Set<string>();
  const postcodes = new Set<string>();
  let hours = false;
  let tel = false;
  let mapsLink = false;
  let schema = false;
  for (const p of pages) {
    p.local?.phones.forEach((x) => phones.add(x));
    p.local?.postcodes.forEach((x) => postcodes.add(x));
    hours ||= !!p.local?.hours;
    tel ||= !!p.local?.tel;
    mapsLink ||= !!p.local?.mapsLink;
    schema ||= typesOn(p).some((t) => LOCAL_BUSINESS_TYPES.has(t));
  }
  if (!schema && !phones.size && !postcodes.size) return null;
  return { phones: [...phones], postcodes: [...postcodes], hours, tel, mapsLink, schema };
}

/** The most specific schema.org type the home page's own words point to. Words in the title, h1 and description only. */
const TYPE_WORDS: [RegExp, string][] = [
  [/\bplumb(er|ing)\b|\bheating engineer|\bboiler/i, "Plumber"],
  [/\belectric(ian|al contractor)s?\b/i, "Electrician"],
  [/\broof(er|ing)s?\b|\bguttering\b/i, "RoofingContractor"],
  [/\b(painter|decorat(or|ing))s?\b/i, "HousePainter"],
  [/\blocksmiths?\b/i, "Locksmith"],
  [/\b(builders?|building contractor|construction|extensions?|renovations?)\b/i, "GeneralContractor"],
  [/\b(hvac|air ?con(ditioning)?)\b/i, "HVACBusiness"],
  [/\b(caf[eé]s?|coffee (shop|house|roasters?))\b/i, "CafeOrCoffeeShop"],
  [/\bbaker(y|ies)\b/i, "Bakery"],
  [/\b(restaurant|bistro|brasserie|trattoria)s?\b/i, "Restaurant"],
  [/\b(pub|bar|inn)\b/i, "BarOrPub"],
  [/\bnail(s| salon| bar)\b/i, "NailSalon"],
  [/\b(hair(dresser|dressing| salon)?|barbers?)\b/i, "HairSalon"],
  [/\b(beauty|aesthetics?|skin (clinic|care)|spa)\b/i, "BeautySalon"],
  [/\bflorists?\b|\bflowers\b/i, "Florist"],
  [/\bdent(ist|al)\b/i, "Dentist"],
  [/\b(garage|mechanic|mot|car repairs?)\b/i, "AutoRepair"],
  [/\b(accountants?|bookkeep(er|ing))\b/i, "AccountingService"],
  [/\b(solicitors?|lawyers?)\b/i, "LegalService"],
  [/\b(estate agents?|lettings)\b/i, "RealEstateAgent"],
  [/\b(gym|fitness)\b/i, "ExerciseGym"],
  [/\b(removals?|removal company)\b/i, "MovingCompany"],
  [/\b(veterinary|vets?)\b/i, "VeterinaryCare"],
  [/\b(shop|store|boutique)\b/i, "Store"],
];

export function guessBusinessType(p: PageData | undefined): string {
  if (!p) return "LocalBusiness";
  const words = [p.title, ...p.h1s, p.description].filter(Boolean).join(" ");
  return TYPE_WORDS.find(([re]) => re.test(words))?.[1] ?? "LocalBusiness";
}

/** The business name, from og:site_name, or the last part of the home page title ("Roofing in Durham | Smith Roofing"). */
const titleParts = (t: string | null) => (t ?? "").split(/\s[|\-–—:•·]\s/).map((x) => x.trim()).filter(Boolean);

/**
 * The business name: og:site_name, else the part of the title that repeats across pages ("Roofing | JW Scudder"
 * and "Contact | JW Scudder" share "JW Scudder"), else the name in the home page's own markup, else the title's last part.
 */
export function businessName(ctx: SiteContext): string | null {
  const home = homeOf(ctx);
  if (home?.local?.siteName) return home.local.siteName;
  const pages = htmlPages(ctx);
  const counts = new Map<string, number>();
  for (const p of pages) for (const part of new Set(titleParts(p.title))) counts.set(part, (counts.get(part) ?? 0) + 1);
  const shared = [...counts.entries()].filter(([, n]) => n >= 2 && n * 2 >= pages.length).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0];
  if (shared && pages.length >= 2) return shared[0];
  for (const b of home?.jsonLd ?? []) {
    const nodes = [b.parsed].flat() as Record<string, unknown>[];
    for (const n of nodes.flatMap((x) => (x && Array.isArray(x["@graph"]) ? (x["@graph"] as Record<string, unknown>[]) : [x]))) {
      if (n && typeof n.name === "string" && /Organization|WebSite|Business/.test(String(n["@type"]))) return n.name;
    }
  }
  const parts = titleParts(home?.title ?? null);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? null;
}

/** Trades that go to the customer: their opening hours and a map matter less than a phone number. */
const VISITS_CUSTOMERS = new Set(["Plumber", "Electrician", "RoofingContractor", "HousePainter", "Locksmith", "GeneralContractor", "HVACBusiness", "MovingCompany"]);

/** A LocalBusiness block filled in only from what the site shows. The owner checks it and adds the rest. */
export function draftLocalBusiness(ctx: SiteContext): Record<string, unknown> {
  const home = homeOf(ctx);
  const sig = localSignals(ctx);
  const draft: Record<string, unknown> = { "@context": "https://schema.org", "@type": guessBusinessType(home) };
  const name = businessName(ctx);
  if (name) draft.name = name;
  draft.url = ctx.origin + "/";
  if (sig?.phones[0]) draft.telephone = sig.phones[0];
  if (sig?.postcodes[0]) draft.address = { "@type": "PostalAddress", postalCode: sig.postcodes[0], addressCountry: "GB" };
  return draft;
}

/** Free addresses that website builders give out. A business on one of these looks temporary to customers. */
const FREE_HOSTS: [RegExp, string][] = [
  [/\.godaddysites\.com$/, "GoDaddy"],
  [/\.wixsite\.com$|\.wixstudio\.io$/, "Wix"],
  [/\.squarespace\.com$/, "Squarespace"],
  [/\.myshopify\.com$/, "Shopify"],
  [/\.webflow\.io$/, "Webflow"],
  [/\.wordpress\.com$/, "WordPress.com"],
  [/\.weebly\.com$|\.square\.site$/, "Square"],
  [/\.business\.site$/, "Google"],
  [/\.carrd\.co$/, "Carrd"],
  [/\.mystrikingly\.com$/, "Strikingly"],
  [/\.jimdosite\.com$|\.jimdofree\.com$/, "Jimdo"],
  [/\.site123\.me$/, "SITE123"],
  [/\.ueniweb\.com$/, "UENI"],
];

/** Pages a website builder made for you that nobody finished: default posts, sample pages, placeholder text, numbered copies. */
const TEMPLATE_PATHS = /^\/(hello-world|sample-page|category\/uncategori[sz]ed)\/?$/i;
const TEMPLATE_TITLES = /^(hello world!?|sample page|uncategori[sz]ed|untitled( page)?|new page|blank( page)?|page \d+)(\s[|\-–—].*)?$|\s[|\-–—]\s(my ?site|site title|my website)$/i;
const NUMBERED_SLUG = /\/(copy-of-[a-z0-9-]+|new-page(-\d+)?|blank(-\d+)?|untitled(-\d+)?|(about|about-us|contact|contact-us|home|services|menu|gallery|projects|our-story|team|shop|book|blog|page)-\d+)\/?$/i;

export const localChecks: Check[] = [
  {
    id: "robots.site-blocked",
    run(ctx) {
      const home = homeOf(ctx);
      const url = ctx.origin + "/";
      const out: Finding[] = [];
      if (ctx.robots.found && !isAllowed(ctx.robots, url, "googlebot")) {
        out.push(
          finding(
            "robots.site-blocked",
            "critical",
            url,
            "robots.txt tells Google not to crawl the home page, so the site cannot appear in Google at all",
            {
              kind: "robots",
              recipe: "Remove the Disallow rule that covers / for Googlebot or * in robots.txt (usually a leftover `Disallow: /` from when the site was being built). Keep any narrower rules you meant.",
              safe: false,
            },
            "Re-crawl: robots.txt allows Googlebot to fetch the home page",
            { robots: ctx.robots.raw.slice(0, 500) },
          ),
        );
      }
      if (home && home.status === 200 && hasNoindex(home)) {
        out.push(
          pageFinding(
            home,
            "robots.site-blocked",
            "critical",
            `The home page tells search engines not to index it (${[home.robotsMeta, home.xRobotsTag].filter(Boolean).join("; ")}), so it will not appear in Google`,
            {
              kind: "robots",
              recipe: "Remove noindex from the home page: the robots meta tag, the X-Robots-Tag header, or the builder's \"hide from search engines\" setting.",
              safe: false,
            },
            "Re-crawl: the home page has no noindex",
          ),
        );
      }
      return out;
    },
  },
  {
    id: "local.phone-not-tappable",
    applies: (ctx) => !!localSignals(ctx)?.phones.length,
    run(ctx) {
      const sig = localSignals(ctx);
      if (!sig?.phones.length || sig.tel) return [];
      const page = htmlPages(ctx).find((p) => p.local?.phones.length) ?? homeOf(ctx);
      if (!page) return [];
      const n = sig.phones[0];
      return [
        pageFinding(
          page,
          "local.phone-not-tappable",
          "medium",
          `The phone number ${n} is shown as text but no page has a tap-to-call link, so on many phones people have to copy it by hand`,
          {
            kind: "html",
            recipe: `Make the number a link: <a href="tel:${n.replace(/[^\d+]/g, "").replace(/^0/, "+44")}">${n}</a>. Builders call this a phone link or call button.`,
            safe: true,
          },
          "Re-crawl: at least one page has a tel: link",
          { phones: sig.phones },
        ),
      ];
    },
  },
  {
    id: "local.contact-details-missing",
    applies: (ctx) => !!localSignals(ctx),
    run(ctx) {
      const sig = localSignals(ctx);
      const home = homeOf(ctx);
      if (!sig || !home) return [];
      const missing: string[] = [];
      const visits = VISITS_CUSTOMERS.has(guessBusinessType(home));
      if (!sig.phones.length) missing.push("phone number");
      if (!sig.hours && !visits) missing.push("opening hours");
      if (!sig.mapsLink && !visits) missing.push("a link to your Google Business Profile or map");
      if (!missing.length) return [];
      return [
        finding(
          "local.contact-details-missing",
          "low",
          home.url,
          `This looks like a local business, but no crawled page shows ${missing.join(", ")}`,
          {
            kind: "content",
            recipe:
              "Show the details customers look for on the home or contact page, as text (not only in an image): phone number, opening hours, and a link to the Google Business Profile or an embedded map. A business that visits customers can leave out its street address. Keep them the same as on the Google profile.",
            safe: true,
          },
          "Re-crawl: a crawled page shows a phone number, opening hours and a Google Maps or Business Profile link",
          { missing, phones: sig.phones, postcodes: sig.postcodes },
        ),
      ];
    },
  },
  {
    id: "local.free-subdomain",
    run(ctx) {
      const host = new URL(ctx.origin).hostname.toLowerCase();
      const hit = FREE_HOSTS.find(([re]) => re.test(host));
      if (!hit) return [];
      return [
        finding(
          "local.free-subdomain",
          "medium",
          ctx.origin + "/",
          `The site is on a free ${hit[1]} address (${host}) rather than its own domain name`,
          {
            kind: "redirect",
            recipe: `Buy a domain (from about £10 a year) and connect it in ${hit[1]}'s domain settings; the free address then redirects to it. Customers trust it more, it is easier to say and remember, and it stays yours if you ever change builder.`,
            safe: false,
          },
          "Re-crawl: the site answers on its own domain",
          { host, builder: hit[1] },
        ),
      ];
    },
  },
  {
    id: "content.leftover-template",
    run(ctx) {
      const items: { url: string; why: string; serious: boolean }[] = [];
      for (const p of htmlPages(ctx)) {
        const path = new URL(p.url).pathname;
        const title = (p.title ?? "").trim();
        if (TEMPLATE_PATHS.test(path)) items.push({ url: p.url, why: `the builder's default address ${path}${title ? ` (now titled "${title}")` : ""}`, serious: true });
        else if (/\s[|\-–—]\s(my ?site|site title|my website)$/i.test(title)) items.push({ url: p.url, why: `the builder's default site name in the title ("${title}")`, serious: true });
        else if (TEMPLATE_TITLES.test(title)) items.push({ url: p.url, why: `default page "${title}"`, serious: true });
        else if (p.local?.lorem) items.push({ url: p.url, why: "placeholder text (lorem ipsum, \"Double-click to edit\")", serious: true });
        else if (p.local?.telPlaceholder) items.push({ url: p.url, why: "a placeholder phone link (tel:+10000000000)", serious: true });
        else if (NUMBERED_SLUG.test(path)) items.push({ url: p.url, why: `a numbered or copied page address (${path})`, serious: false });
      }
      for (const l of new Set(htmlPages(ctx).flatMap((p) => p.internalLinks))) {
        try {
          const path = new URL(l).pathname;
          if (TEMPLATE_PATHS.test(path) && !items.some((i) => i.url === l)) items.push({ url: l, why: `a link to the default page ${path}`, serious: true });
        } catch {
          /* not a URL */
        }
      }
      if (!items.length) return [];
      const serious = items.some((i) => i.serious);
      return [
        finding(
          "content.leftover-template",
          serious ? "medium" : "low",
          items[0].url,
          `${items.length} page${items.length > 1 ? "s" : ""} still look${items.length > 1 ? "" : "s"} like the builder's starter content: ${items.slice(0, 3).map((i) => i.why).join("; ")}`,
          {
            kind: "content",
            recipe:
              'Delete starter pages and posts you do not use (WordPress: "Hello world!", "Sample Page"; empty the "Uncategorized" category or rename it). Replace placeholder text. Give numbered pages (about-5, new-page-4, copy-of-home) a clean address and redirect the old one.',
            safe: false,
          },
          "Re-crawl: no default pages, placeholder text or numbered page addresses",
          { items: items.slice(0, 30), total: items.length },
        ),
      ];
    },
  },
  {
    id: "local.nap-mismatch",
    applies: (ctx) => !!localSignals(ctx)?.schema,
    run(ctx) {
      // The postcode in the business markup should be one the pages show. Google's local results trust a business
      // whose name, address and phone agree everywhere; a moved shop with old markup sends people to the wrong place.
      const shown = new Set<string>();
      const display = new Map<string, string>();
      const marked: { code: string; url: string }[] = [];
      const norm = (c: string) => c.replace(/\s+/g, "").toUpperCase();
      for (const p of htmlPages(ctx)) {
        p.local?.postcodes.forEach((c) => {
          shown.add(norm(c));
          if (!display.has(norm(c))) display.set(norm(c), c);
        });
        const walk = (n: unknown) => {
          if (Array.isArray(n)) return n.forEach(walk);
          if (!n || typeof n !== "object") return;
          const o = n as Record<string, unknown>;
          if (Array.isArray(o["@graph"])) walk(o["@graph"]);
          const a = o.address as Record<string, unknown> | undefined;
          if (a && typeof a === "object" && typeof a.postalCode === "string" && a.postalCode.trim()) marked.push({ code: a.postalCode.trim(), url: p.url });
        };
        p.jsonLd.forEach((b) => walk(b.parsed));
      }
      if (!marked.length || !shown.size) return [];
      const off = marked.find((m) => !shown.has(norm(m.code)));
      if (!off) return [];
      // Any text inside the markup also lands in the page text on some builders; compare against visible postcodes only.
      const visible = [...shown].filter((c) => !marked.some((m) => norm(m.code) === c)).map((c) => display.get(c) ?? c);
      if (!visible.length) return [];
      return [
        finding(
          "local.nap-mismatch",
          "medium",
          off.url,
          `The business details for search engines give the postcode ${off.code}, but the pages show ${visible.slice(0, 3).join(", ")}`,
          {
            kind: "schema",
            recipe:
              "Make the address the same everywhere: the business markup (often the builder's business settings or an SEO plugin's local settings), the contact page, the footer and the Google Business Profile. If the business moved, update the old one.",
            safe: false,
          },
          "Re-crawl: the postcode in the LocalBusiness markup is one the pages show",
          { marked: off.code, shown: visible.slice(0, 10) },
        ),
      ];
    },
  },
];
