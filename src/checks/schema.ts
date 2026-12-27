import type { Check, Finding } from "../types.js";
import { finding, pageFinding, htmlPages, indexablePages, isHome } from "./helpers.js";
import { LOCAL_BUSINESS_TYPES, ORGANIZATION_TYPES, SERVICE_TYPES } from "./schema-types.js";
import { draftLocalBusiness, localSignals } from "./local.js";

/** "https://schema.org/Plumber" and "schema:Plumber" are the same type as "Plumber". */
const bare = (t: string) => t.replace(/^(?:https?:\/\/schema\.org\/|schema:)/i, "");

function typesIn(parsed: unknown): string[] {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      const t = o["@type"];
      if (typeof t === "string") out.push(bare(t));
      if (Array.isArray(t)) out.push(...t.filter((x): x is string => typeof x === "string").map(bare));
      if (Array.isArray(o["@graph"])) walk(o["@graph"]);
    }
  };
  walk(parsed);
  return out;
}

function nodesIn(parsed: unknown): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      if (o["@type"]) out.push(o);
      if (Array.isArray(o["@graph"])) walk(o["@graph"]);
    }
  };
  walk(parsed);
  return out;
}

const typeList = (n: Record<string, unknown>): string[] => {
  const t = n["@type"];
  return (typeof t === "string" ? [t] : Array.isArray(t) ? t.filter((x): x is string => typeof x === "string") : []).map(bare);
};
/** Who runs the site: any Organization or LocalBusiness subtype (Plumber, Bakery, NGO), or a Person. */
const isOrg = (t: string) => t === "Person" || ORGANIZATION_TYPES.has(t) || LOCAL_BUSINESS_TYPES.has(t);
const isArticle = (t: string) => /^(Article|BlogPosting|NewsArticle|TechArticle|Report|ScholarlyArticle)$/.test(t);
const filled = (v: unknown) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length);
const isProduct = (t: string) => t === "Product" || t === "ProductGroup" || t === "Vehicle" || t === "Car";
const isLocalBusiness = (t: string) => LOCAL_BUSINESS_TYPES.has(t);
/** An offer of a service. ProfessionalService, LegalService and the like are LocalBusiness types, so they are not here. */
const isService = (t: string) => SERVICE_TYPES.has(t);
/** Types that describe something on sale or bookable: a page carrying any of them has its offer marked up. */
const isCommercial = (t: string) =>
  isProduct(t) || isLocalBusiness(t) || isService(t) ||
  /^(Offer|AggregateOffer|Event|Course|Book|Trip|SoftwareApplication|WebApplication|MobileApplication|VideoGame|Menu)$/.test(t);
const nodesOf = (p: { jsonLd: { parsed: unknown }[] }) => p.jsonLd.flatMap((b) => nodesIn(b.parsed));
const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);
const anyPage = (ctx: Parameters<Check["run"]>[0], is: (t: string) => boolean) => htmlPages(ctx).some((p) => nodesOf(p).some((n) => typeList(n).some(is)));

export const schemaChecks: Check[] = [
  {
    id: "schema.invalid-json",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of htmlPages(ctx)) {
        p.jsonLd.forEach((b, i) => {
          if (b.parsed !== null) return;
          out.push(
            pageFinding(
            p,
            "schema.invalid-json",
            "high",
              `JSON-LD block ${i + 1} does not parse: ${b.error}`,
              { kind: "schema", recipe: "Fix the JSON (trailing commas, unescaped quotes, HTML entities). Validate with JSON.parse before shipping.", safe: true },
              "Re-crawl: every application/ld+json block parses",
              { snippet: b.raw.slice(0, 200) },
            ),
          );
        });
      }
      return out;
    },
  },
  {
    id: "schema.missing-context",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of htmlPages(ctx)) {
        p.jsonLd.forEach((b, i) => {
          if (b.parsed === null) return;
          const nodes = Array.isArray(b.parsed) ? b.parsed : [b.parsed];
          const missing = nodes.some((n) => n && typeof n === "object" && !("@context" in (n as object)));
          if (!missing) return;
          out.push(
            pageFinding(
            p,
            "schema.missing-context",
            "medium",
              `JSON-LD block ${i + 1} has no @context`,
              { kind: "schema", recipe: 'Add "@context": "https://schema.org" to the top-level object.', safe: true },
              "Re-crawl: every JSON-LD top-level object has @context",
            ),
          );
        });
      }
      return out;
    },
  },
  {
    id: "schema.home-missing-org",
    run(ctx) {
      const home = htmlPages(ctx).find((p) => isHome(p.url, ctx.origin));
      if (!home) return [];
      const types = home.jsonLd.flatMap((b) => typesIn(b.parsed));
      if (types.some((t) => t === "WebSite" || isOrg(t))) return [];
      // A café, salon or roofer is a local business: tell search engines what kind, where and when, filled in from the site.
      const local = localSignals(ctx);
      if (local) {
        const draft = draftLocalBusiness(ctx);
        const why = [local.phones[0] && `phone ${local.phones[0]}`, local.postcodes[0] && `postcode ${local.postcodes[0]}`].filter(Boolean).join(", ");
        return [
          finding(
            "schema.home-missing-org",
            "medium",
            home.url,
            `This looks like a local business${why ? ` (${why} on the site)` : ""}, but the home page does not tell search engines what the business is, where it is or when it is open${types.length ? ` (found: ${types.join(", ")})` : ""}`,
            {
              kind: "schema",
              recipe: `Add a ${draft["@type"]} JSON-LD block to the home page. data.draft is filled in from what the site already shows; check it, then add the street address (unless you visit customers), openingHoursSpecification and sameAs links to your Google, Facebook and other profiles. Use the same name, address and phone as your Google Business Profile.`,
              safe: true,
            },
            "Re-crawl: home page JSON-LD includes a LocalBusiness type",
            { types, local: true, draft },
          ),
        ];
      }
      return [
        finding(
          "schema.home-missing-org",
          "low",
          home.url,
          `Home page has no Organization or WebSite structured data${types.length ? ` (found: ${types.join(", ")})` : ""}`,
          {
            kind: "schema",
            recipe: "Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.",
            safe: true,
          },
          "Re-crawl: home page JSON-LD includes Organization or WebSite",
          { types },
        ),
      ];
    },
  },
  {
    id: "schema.org-no-sameas",
    applies: (ctx) => {
      const home = htmlPages(ctx).find((p) => isHome(p.url, ctx.origin));
      return !!home && nodesOf(home).some((n) => typeList(n).some(isOrg));
    },
    run(ctx) {
      const home = htmlPages(ctx).find((p) => isHome(p.url, ctx.origin));
      if (!home) return [];
      const orgs = home.jsonLd.flatMap((b) => nodesIn(b.parsed)).filter((n) => typeList(n).some(isOrg));
      if (!orgs.length || orgs.some((n) => filled(n.sameAs))) return [];
      return [
        finding(
          "schema.org-no-sameas",
          "low",
          home.url,
          `${typeList(orgs[0]).join(", ")} structured data on the home page has no sameAs, so search and answer engines cannot tie the site to its other profiles`,
          {
            kind: "schema",
            recipe:
              "Add sameAs with the real URLs of the organisation's own profiles (GitHub, LinkedIn, X, Wikipedia or Wikidata, app stores, package registries). Take them from the footer or ask the owner. Never guess a URL.",
            safe: true,
          },
          "Re-crawl: the home page Organization or Person has a non-empty sameAs",
          { types: typeList(orgs[0]) },
        ),
      ];
    },
  },
  {
    id: "schema.article-incomplete",
    applies: (ctx) => anyPage(ctx, isArticle),
    run(ctx) {
      const out: Finding[] = [];
      for (const p of indexablePages(ctx)) {
        const articles = p.jsonLd.flatMap((b) => nodesIn(b.parsed)).filter((n) => typeList(n).some(isArticle));
        for (const a of articles.slice(0, 1)) {
          const missing = ["headline", "datePublished", "dateModified", "author"].filter((k) => !filled(a[k]));
          if (!missing.length) continue;
          out.push(
            pageFinding(
              p,
              "schema.article-incomplete",
              "low",
              `${typeList(a).join(", ")} structured data is missing ${missing.join(", ")}: answer engines weigh who wrote a page and how fresh it is`,
              {
                kind: "schema",
                recipe:
                  "Fill the missing properties from what the page already shows: headline from the h1, author as a Person with name and url, datePublished and dateModified in ISO 8601 from the CMS. If the page shows no date or author, ask the owner rather than invent one.",
                safe: true,
              },
              "Re-crawl: the Article node has headline, datePublished, dateModified and author",
              { missing },
            ),
          );
        }
      }
      return out;
    },
  },
  {
    id: "schema.product-incomplete",
    applies: (ctx) => anyPage(ctx, isProduct),
    run(ctx) {
      const out: Finding[] = [];
      for (const p of indexablePages(ctx)) {
        const product = nodesOf(p).find((n) => typeList(n).some(isProduct));
        if (!product) continue;
        const missing: string[] = [];
        if (!filled(product.name)) missing.push("name");
        const objects = (v: unknown) => asList(v).filter((o): o is Record<string, unknown> => !!o && typeof o === "object");
        // A ProductGroup (Shopify and WooCommerce variants) carries price and stock on each variant in hasVariant,
        // which is how Google documents it. Read the first variant's offer rather than demand one on the group.
        const variants = objects(product.hasVariant);
        const offers = objects(product.offers).length ? objects(product.offers) : (variants.map((v) => objects(v.offers)).find((o) => o.length) ?? []);
        const rated = [product, ...variants].some((n) => filled(n.review) || filled(n.aggregateRating));
        if (!offers.length && !rated) missing.push("offers, review or aggregateRating (one is required)");
        for (const o of offers.slice(0, 1)) {
          const spec = (o.priceSpecification ?? {}) as Record<string, unknown>;
          if (!filled(o.price) && !filled(o.lowPrice) && !filled(spec.price)) missing.push("offers.price");
          if (!filled(o.priceCurrency) && !filled(spec.priceCurrency)) missing.push("offers.priceCurrency");
          if (!filled(o.availability)) missing.push("offers.availability");
        }
        if (!filled(product.image) && !variants.some((v) => filled(v.image))) missing.push("image");
        if (!missing.length) continue;
        const ineligible = missing.some((m) => m === "name" || m.startsWith("offers, review") || m === "offers.price" || m === "offers.priceCurrency");
        out.push(
          pageFinding(
            p,
            "schema.product-incomplete",
            ineligible ? "medium" : "low",
            `${typeList(product).join(", ")} structured data is missing ${missing.join(", ")}${ineligible ? ": the page is not eligible for product rich results (price, stock and ratings in search)" : ""}`,
            {
              kind: "schema",
              recipe:
                "Fill the missing properties from what the page already shows: name from the h1, image from the main product photo, offers as an Offer with price (a number, no currency symbol), priceCurrency (ISO 4217, e.g. GBP), availability (https://schema.org/InStock or OutOfStock) and url. Add aggregateRating or review only from real reviews shown on the page; never invent them.",
              safe: true,
            },
            "Re-crawl: the Product node has name, image and an Offer with price, priceCurrency and availability",
            { missing, types: typeList(product) },
          ),
        );
      }
      return out;
    },
  },
  {
    id: "schema.localbusiness-incomplete",
    applies: (ctx) => anyPage(ctx, isLocalBusiness),
    run(ctx) {
      const out: Finding[] = [];
      // Builders such as Squarespace print the same site-wide LocalBusiness block on every page. That is one
      // thing to fix in one settings screen, so it is reported once (on the home page when crawled), with the page count.
      const seen = new Map<string, Finding>();
      const pages = [...indexablePages(ctx)].sort((a, b) => Number(isHome(b.url, ctx.origin)) - Number(isHome(a.url, ctx.origin)));
      for (const p of pages) {
        const biz = nodesOf(p).find((n) => typeList(n).some(isLocalBusiness));
        if (!biz) continue;
        const missing = ["name", "address", "telephone", "openingHoursSpecification", "url"].filter(
          (k) => !filled(biz[k]) && !(k === "openingHoursSpecification" && filled(biz.openingHours)),
        );
        if (!missing.length) continue;
        const key = JSON.stringify(biz);
        const already = seen.get(key);
        if (already) {
          const d = already.data as { pages: number };
          d.pages++;
          continue;
        }
        const ineligible = missing.includes("name") || missing.includes("address");
        const f = (
          pageFinding(
            p,
            "schema.localbusiness-incomplete",
            ineligible ? "medium" : "low",
            `${typeList(biz).join(", ")} structured data is missing ${missing.join(", ")}${ineligible ? ": without name and address Google cannot use it for local results" : ""}`,
            {
              kind: "schema",
              recipe:
                "Fill from the contact page and footer: name, address as a PostalAddress (streetAddress, addressLocality, postalCode, addressCountry), telephone in international format, openingHoursSpecification from the opening hours shown, url of the site. Use the most specific type (AutoRepair, Dentist, Store). Leave out anything the site does not state.",
              safe: true,
            },
            "Re-crawl: the LocalBusiness node has name, address, telephone, opening hours and url",
            { missing, types: typeList(biz), pages: 1 },
          )
        );
        seen.set(key, f);
        out.push(f);
      }
      for (const f of out) {
        const n = (f.data as { pages: number }).pages;
        if (n > 1) f.evidence += ` (the same block is on ${n} crawled pages: fix it once, site-wide)`;
      }
      return out;
    },
  },
  {
    id: "schema.service-incomplete",
    applies: (ctx) => anyPage(ctx, isService),
    run(ctx) {
      const out: Finding[] = [];
      for (const p of indexablePages(ctx)) {
        const svc = nodesOf(p).find((n) => typeList(n).some(isService));
        if (!svc) continue;
        const missing = ["name", "description", "provider", "areaServed"].filter((k) => !filled(svc[k]));
        if (!missing.length) continue;
        out.push(
          pageFinding(
            p,
            "schema.service-incomplete",
            "low",
            `${typeList(svc).join(", ")} structured data is missing ${missing.join(", ")}: search and answer engines cannot tell what is offered, by whom or where`,
            {
              kind: "schema",
              recipe:
                "Fill from the page: name and description of the service as the page states them, provider as a reference to the site's Organization or LocalBusiness (@id), areaServed as the places the page says it covers, and offers with price and priceCurrency where a price is shown. Google shows no special result for Service, so this helps understanding, not appearance.",
              safe: true,
            },
            "Re-crawl: the Service node has name, description, provider and areaServed",
            { missing, types: typeList(svc) },
          ),
        );
      }
      return out;
    },
  },
  {
    id: "schema.offer-unmarked",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of indexablePages(ctx)) {
        if (isHome(p.url, ctx.origin) || !p.commerce?.price || !p.commerce.buy) continue;
        if (nodesOf(p).some((n) => typeList(n).some(isCommercial))) continue;
        out.push(
          pageFinding(
            p,
            "schema.offer-unmarked",
            "medium",
            "The page shows a price and a buy, book or quote action, but has no Product, Offer or Service structured data",
            {
              kind: "schema",
              recipe:
                "Add JSON-LD for what the page sells: Product with an Offer (price, priceCurrency, availability) for goods, Service with provider and offers for a service, or LocalBusiness for a place. Take every value from the page itself; leave out what it does not show.",
              safe: true,
            },
            "Re-crawl: the page carries Product, Offer, Service or LocalBusiness structured data",
          ),
        );
      }
      return out;
    },
  },
  {
    id: "schema.page-missing",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of indexablePages(ctx)) {
        if (isHome(p.url, ctx.origin) || p.jsonLd.length) continue;
        out.push(
          pageFinding(
            p,
            "schema.page-missing",
            "low",
            "Indexable page has no structured data at all",
            {
              kind: "schema",
              recipe:
                "Add JSON-LD in the page template for what the page is: Product or Service for something on sale, SoftwareApplication or WebApplication for a tool or game, Article for a post, plus BreadcrumbList from the page's path. Only values the page shows; when the right type is unclear, ask the owner.",
              safe: true,
            },
            "Re-crawl: the page has at least one JSON-LD block",
          ),
        );
      }
      return out;
    },
  },
];
