import { page, type Site } from "../helpers/server.js";

const ORG = JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: "Brand", url: "https://example.com", sameAs: ["https://github.com/example"] });
const ARTICLE = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: "About the Brand",
  datePublished: "2026-09-01",
  dateModified: "2026-10-01",
  author: { "@type": "Person", name: "A Person" },
});

const PRODUCT = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Brand Pro plan",
  image: "https://example.com/pro.png",
  offers: { "@type": "Offer", price: "49.00", priceCurrency: "GBP", availability: "https://schema.org/InStock", url: "https://example.com/pricing/" },
});
const WEBPAGE = JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", name: "A translated page" });

export function goodSite(origin: string): Site {
  const urls = ["/", "/about/", "/pricing/", "/zh-hans/", "/zh-hant-tw/", "/sr-latn-rs/"];
  // A correct hreflang set using script subtags and a UN M.49 area. Every page lists the whole set, itself included.
  const set = [
    { lang: "zh-Hans", href: `${origin}/zh-hans/` },
    { lang: "zh-Hant-TW", href: `${origin}/zh-hant-tw/` },
    { lang: "sr-Latn-RS", href: `${origin}/sr-latn-rs/` },
    { lang: "es-419", href: `${origin}/sr-latn-rs/` },
    { lang: "lo-LA", href: `${origin}/zh-hans/` },
    { lang: "x-default", href: `${origin}/zh-hans/` },
  ];
  return {
    "/robots.txt": { body: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n` },
    "/llms.txt": { body: `# Brand\n\n> A test site.\n\n## Pages\n\n- [About](${origin}/about/): who we are\n` },
    "/sitemap.xml": {
      body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${origin}${u}</loc><lastmod>2026-10-01</lastmod></url>`).join("")}</urlset>`,
    },
    "/": {
      body: page({
        title: "Brand: a test site that does everything right",
        description: "The home page of a test fixture that should produce no findings at all when crawled by ShipSEO.",
        canonical: `${origin}/`,
        jsonLd: [ORG],
        links: ["/about/", "/pricing/", "/zh-hans/", "/zh-hant-tw/", "/sr-latn-rs/"],
        images: ['<img src="/a.png" alt="A described image" width="600" height="400">'],
      }),
    },
    "/about/": {
      body: page({
        title: "About the Brand test fixture | Brand",
        jsonLd: [ARTICLE],
        words: 700,
        h2: ["Who runs the Brand?", "Why does the fixture exist?"],
        description: "Who is behind the test fixture and why it exists, written to be unique and long enough for the check.",
        canonical: `${origin}/about/`,
        links: ["/", "/pricing/"],
      }),
    },
    "/pricing/": {
      body: page({
        title: "Pricing for the Brand test fixture | Brand",
        description: "Plans and prices for the fixture, with a description that is distinct from every other page on the site.",
        canonical: `${origin}/pricing/`,
        jsonLd: [PRODUCT],
        html: ["<p>Pro plan: £49.00 a month</p>", "<button>Add to basket</button>"],
        links: ["/", "/about/"],
      }),
    },
    "/zh-hans/": {
      body: page({
        title: "简体中文页面 | Brand",
        description: "The simplified Chinese page of the fixture, part of a correct hreflang set with script subtags that must pass.",
        canonical: `${origin}/zh-hans/`,
        lang: "zh-Hans",
        jsonLd: [WEBPAGE],
        hreflang: set,
        links: ["/"],
      }),
    },
    "/zh-hant-tw/": {
      body: page({
        title: "繁體中文（台灣）頁面 | Brand",
        description: "The traditional Chinese page for Taiwan, listing the same hreflang set as its siblings so reciprocity holds.",
        canonical: `${origin}/zh-hant-tw/`,
        lang: "zh-Hant-TW",
        jsonLd: [WEBPAGE],
        hreflang: set,
        links: ["/"],
      }),
    },
    "/sr-latn-rs/": {
      body: page({
        title: "Srpska stranica latinicom | Brand",
        description: "The Serbian Latin-script page for Serbia, the third member of the fixture's hreflang set, also es-419 here.",
        canonical: `${origin}/sr-latn-rs/`,
        lang: "sr-Latn-RS",
        jsonLd: [WEBPAGE],
        hreflang: set,
        links: ["/"],
      }),
    },
  };
}

const SELLING = (path: string, title: string, jsonLd: string[], html: string[] = []) => ({
  [path]: { body: page({ title, description: `${title}: a fixture page with its own description, long enough to pass the length check.`, jsonLd, html }) },
});

export function badSite(origin: string): Site {
  const sitemapUrls = ["/", "/dup-a/", "/dup-b/", "/noindex/", "/blocked/page/", "/missing/", "/canon-loop-a/", "/short/", "/generic/"];
  return {
    ...SELLING("/shop/widget/", "Blue widget, the product page", ['{"@context":"https://schema.org","@type":"Product","name":"Blue widget","offers":{"@type":"Offer","priceCurrency":"GBP"}}']),
    ...SELLING("/services/repair/", "Widget repair, the service page", ['{"@context":"https://schema.org","@type":"Service","name":"Widget repair"}']),
    ...SELLING("/visit/", "Visit the widget shop in person", ['{"@context":"https://schema.org","@type":"Store","name":"Widget shop"}']),
    ...SELLING("/buy/", "Buy a red widget today", [], ["<p>Red widget £19.99</p>", '<a class="btn" href="/basket/">Add to basket</a>']),
    "/robots.txt": {
      body: `User-agent: *\nDisallow: /blocked/\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: PerplexityBot\nDisallow: /\n\nUser-agent: OAI-SearchBot\nDisallow: /dup-a/\n`,
    },
    "/sitemap.xml": {
      body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapUrls.map((u) => `<url><loc>${origin}${u}</loc></url>`).join("")}</urlset>`,
    },
    "/": {
      body: page({
        title: null,
        description: null,
        h1: null,
        canonical: null,
        lang: null,
        viewport: false,
        og: false,
        words: 20,
        jsonLd: ['{"@type": "Thing", "name": "x",}', '{"@type": "Thing", "name": "no context"}'],
        links: ["/dup-a/", "/dup-b/", "/noindex/", "/canon-loop-a/", "/orphan/", "/chain/", "/broken/", "/short/", "/generic/", "/long-title/", "/short-desc/", "/news/page/2/", "/article/orphan/", "/orphan/@TrackLink", "/en/", "/es/", "/shop/widget/", "/services/repair/", "/visit/", "/buy/"],
        images: ['<img src="/no-alt.png">', '<img src="/has-alt.png" alt="ok">'],
      }),
    },
    "/dup-a/": {
      body: page({
        title: "Same Title Here For Two Pages",
        description: "This exact description is shared by two different pages on purpose for testing.",
        h1: ["One", "Two"],
        canonical: "/dup-a/",
        jsonLd: ['{"@context": "https://schema.org", "@type": "BlogPosting", "headline": "One"}'],
      }),
    },
    "/dup-b/": {
      body: page({
        title: "Same Title Here For Two Pages",
        description: "This exact description is shared by two different pages on purpose for testing.",
        canonical: `${origin}/dup-b/`,
        words: 700,
        ogImage: `${origin}/missing-og.png`,
      }),
    },
    "/noindex/": {
      body: page({
        title: "A noindexed page that is in the sitemap, with a deliberately very long title that would otherwise fire title.length",
        robots: "noindex, follow",
        canonical: `${origin}/noindex/`,
        h1: null,
        words: 30,
      }),
    },
    "/news/page/2/": { body: page({ title: "News archive page two, pagination", canonical: `${origin}/news/page/2/` }) },
    "/blocked/page/": { body: page({ title: "Blocked by robots but in the sitemap", canonical: `${origin}/blocked/page/` }) },
    "/missing/": { status: 404, body: "<html><head><title>gone</title></head><body>404</body></html>" },
    "/canon-loop-a/": { body: page({ title: "Canonical loop page A for testing", canonical: `${origin}/canon-loop-b/`, links: ["/canon-loop-b/"] }) },
    "/canon-loop-b/": { body: page({ title: "Canonical loop page B for testing", canonical: `${origin}/canon-loop-a/` }) },
    "/orphan/": { body: page({ title: "An orphan page not in the sitemap", canonical: `${origin}/orphan/` }) },
    "/chain/": { status: 301, headers: { location: "/chain2/" } },
    "/chain2/": { status: 301, headers: { location: "/chain-final/" } },
    "/chain-final/": { body: page({ title: "The final page of a redirect chain", canonical: `${origin}/chain-final/` }) },
    "/short/": { body: page({ title: "Hi", canonical: `${origin}/short/` }) },
    "/generic/": { body: page({ title: "Home", canonical: `${origin}/generic/`, robots: "nosnippet" }) },
    "/long-title/": {
      body: page({ title: "This title is deliberately far too long for a search result and will certainly be truncated by Google", canonical: `${origin}/long-title/` }),
    },
    "/short-desc/": { body: page({ title: "A page with a very short description", description: "Too short.", canonical: `${origin}/short-desc/` }) },
    "/en/": {
      body: page({
        title: "English page of a broken hreflang set",
        canonical: `${origin}/en/`,
        hreflang: [
          { lang: "en-UK", href: `${origin}/en/` },
          { lang: "fr", href: `${origin}/fr/` },
          { lang: "de", href: `${origin}/de/` },
        ],
        links: ["/fr/"],
      }),
    },
    "/fr/": {
      body: page({
        title: "Page en français sans retour vers l'anglais",
        canonical: `${origin}/fr/`,
        // lists de and itself, but not /en/: not reciprocal from en's point of view
        hreflang: [
          { lang: "fr", href: `${origin}/fr/` },
          { lang: "de", href: `${origin}/de/` },
        ],
      }),
    },
    "/es/": {
      body: page({
        title: "Página en español sin autorreferencia",
        canonical: `${origin}/es/`,
        hreflang: [{ lang: "en", href: `${origin}/en/` }],
      }),
    },
  };
}
