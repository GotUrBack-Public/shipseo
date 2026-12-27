import { describe, expect, it } from "vitest";
import { audit, headlines, isLater, plainGuide, renderPlainFixes, renderReport } from "../src/index.js";
import { parsePage, readLocal } from "../src/page.js";
import { businessName, guessBusinessType, localChecks } from "../src/checks/local.js";
import { toWebReport } from "../web/server.js";
import { fetchErrorText } from "../src/crawler.js";
import { httpChecks } from "../src/checks/http.js";
import { LOCAL_BUSINESS_TYPES, ORGANIZATION_TYPES, SERVICE_TYPES } from "../src/checks/schema-types.js";
import type { CrawlResult } from "../src/index.js";
import { page, serve, type Site } from "./helpers/server.js";

/** A two-page trades site whose home page carries the given JSON-LD. */
function site(origin: string, jsonLd: unknown): Site {
  const ld = `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
  return {
    "/robots.txt": { body: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n` },
    "/sitemap.xml": {
      body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url><url><loc>${origin}/about/</loc></url></urlset>`,
    },
    "/": { body: page({ title: "Emergency plumber in Leeds, 24 hours | Smith Plumbing", canonical: `${origin}/`, links: ["/about/"] }).replace("</head>", `${ld}</head>`) },
    "/about/": { body: page({ title: "About Smith Plumbing, a family firm in Leeds | Smith", canonical: `${origin}/about/`, links: ["/"] }) },
  };
}

async function check(jsonLd: unknown): Promise<CrawlResult> {
  const s = await serve((origin) => site(origin, jsonLd));
  try {
    return await audit({ url: s.origin + "/", max: 10 });
  } finally {
    await s.close();
  }
}
const ids = (r: CrawlResult) => r.findings.map((f) => f.id);

describe("schema.org types used by small businesses", () => {
  it("knows the LocalBusiness subtypes trades and shops use", () => {
    for (const t of ["Plumber", "Electrician", "RoofingContractor", "HousePainter", "Locksmith", "Bakery", "CafeOrCoffeeShop", "BarOrPub", "Florist", "NailSalon", "ProfessionalService", "LegalService", "AccountingService", "HomeAndConstructionBusiness"])
      expect(LOCAL_BUSINESS_TYPES.has(t), t).toBe(true);
    for (const t of ["Corporation", "NGO", "SportsTeam", "EducationalOrganization"]) expect(ORGANIZATION_TYPES.has(t), t).toBe(true);
    for (const t of ["ProfessionalService", "LegalService", "FinancialService", "EmergencyService"]) expect(SERVICE_TYPES.has(t), t).toBe(false);
    expect(SERVICE_TYPES.has("Service")).toBe(true);
  });

  it("counts a Plumber, a Bakery or a café as the home page's organisation", async () => {
    for (const type of ["Plumber", "Bakery", "CafeOrCoffeeShop", "https://schema.org/Electrician"]) {
      const r = await check({ "@context": "https://schema.org", "@type": type, name: "Smith", url: "https://example.com/", telephone: "+44 113 000 0000", address: { "@type": "PostalAddress", streetAddress: "1 High St" }, openingHours: "Mo-Fr 08:00-17:00", sameAs: ["https://www.facebook.com/example"] });
      expect(ids(r), type).not.toContain("schema.home-missing-org");
    }
  });

  it("checks a ProfessionalService as a local business, not as a Service offer", async () => {
    const r = await check({ "@context": "https://schema.org", "@type": "ProfessionalService", name: "Smith Accounts", url: "https://example.com/" });
    expect(ids(r)).not.toContain("schema.service-incomplete");
    const lb = r.findings.find((f) => f.id === "schema.localbusiness-incomplete");
    expect(lb?.data?.missing).toEqual(["address", "telephone", "openingHoursSpecification"]);
  });

  it("still checks a real Service node", async () => {
    const r = await check({ "@context": "https://schema.org", "@type": "Service", name: "Boiler servicing" });
    expect(r.findings.find((f) => f.id === "schema.service-incomplete")?.data?.missing).toEqual(["description", "provider", "areaServed"]);
  });
});

describe("a failed request never crashes the run", () => {
  it("turns odd error codes into text", () => {
    expect(fetchErrorText(Object.assign(new TypeError("fetch failed"), { cause: { code: 0 } }), 15000)).toBe("fetch failed");
    expect(fetchErrorText(Object.assign(new TypeError("fetch failed"), { cause: { code: 0, message: "" } }), 15000)).toBe("fetch failed");
    expect(fetchErrorText({ cause: { code: 0 } }, 15000)).toBe("fetch failed");
    expect(fetchErrorText(Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNRESET" } }), 15000)).toBe("ECONNRESET");
    expect(fetchErrorText(Object.assign(new TypeError("fetch failed"), { cause: { errors: [{ code: 0 }, { code: "ETIMEDOUT" }] } }), 15000)).toBe("ETIMEDOUT");
    expect(fetchErrorText(Object.assign(new Error("x"), { name: "AbortError" }), 15000)).toBe("timeout after 15000ms");
    expect(fetchErrorText(undefined, 15000)).toBe("fetch failed");
  });
});

describe("report platform line", () => {
  it("names the website builder, not the generator's first word", async () => {
    const s = await serve((origin) => {
      const base = site(origin, { "@context": "https://schema.org", "@type": "Plumber", name: "Smith" });
      const gd = (b: string) => b.replace("</head>", `<meta name="generator" content="Starfield Technologies; Go Daddy Website Builder 8.0.0000"><link rel="stylesheet" href="https://img1.wsimg.com/blobby/go/site.css"></head>`);
      return { ...base, "/": { body: gd(base["/"].body as string) }, "/about/": { body: gd(base["/about/"].body as string) } };
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 10 });
      const md = renderReport(r);
      expect(md).toContain("- Platform: GoDaddy Website Builder");
      expect(md).not.toContain("Platform: Starfield");
    } finally {
      await s.close();
    }
  });
});

/** Both pages carry the same JSON-LD, as a builder's site-wide block would. */
async function checkBoth(jsonLd: unknown, path = "/about/"): Promise<CrawlResult> {
  const ld = `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
  const s = await serve((origin) => {
    const base = site(origin, jsonLd);
    return { ...base, [path]: { body: (base["/about/"].body as string).replace("</head>", `${ld}</head>`) } };
  });
  try {
    return await audit({ url: s.origin + "/", max: 10 });
  } finally {
    await s.close();
  }
}

describe("findings from one site-wide block", () => {
  it("reports a LocalBusiness block printed on every page once, with the page count", async () => {
    const r = await checkBoth({ "@context": "https://schema.org", "@type": "LocalBusiness", name: "Bean Co", address: { "@type": "PostalAddress", streetAddress: "1 Mill Lane" }, openingHours: "Mo-Sa 08:00-16:00" });
    const fs = r.findings.filter((f) => f.id === "schema.localbusiness-incomplete");
    expect(fs).toHaveLength(1);
    expect(new URL(fs[0].url).pathname).toBe("/");
    expect(fs[0].data?.pages).toBe(2);
    expect(fs[0].evidence).toContain("on 2 crawled pages");
  });
});

describe("Shopify ProductGroup", () => {
  it("reads price and stock from the variants, as Google documents", async () => {
    const group = {
      "@context": "https://schema.org",
      "@type": "ProductGroup",
      name: "House espresso blend",
      productGroupID: "123",
      hasVariant: [{ "@type": "Product", name: "House espresso blend 250g", image: "https://example.com/a.jpg", offers: { "@type": "Offer", price: "9.50", priceCurrency: "GBP", availability: "https://schema.org/InStock" } }],
    };
    const r = await checkBoth(group, "/about/");
    expect(ids(r)).not.toContain("schema.product-incomplete");
    const bare = await checkBoth({ ...group, hasVariant: [{ "@type": "Product", name: "250g" }] });
    expect(bare.findings.find((f) => f.id === "schema.product-incomplete")?.severity).toBe("medium");
  });
});

describe("one dead page, one finding", () => {
  /** A roofer's site: the same menu on three pages links to two project pages that no longer exist. */
  function roofer(origin: string): Site {
    const menu = ["/services/", "/contact/", "/project/roofing/", "/project/loft-conversions/"];
    return {
      "/robots.txt": { body: `User-agent: *\nAllow: /\n` },
      "/": { body: page({ title: "Roofing and guttering in Durham | Smith Roofing", canonical: `${origin}/`, links: menu }) },
      "/services/": { body: page({ title: "Roofing, guttering and loft conversions | Smith Roofing", canonical: `${origin}/services/`, links: menu }) },
      "/contact/": { body: page({ title: "Contact Smith Roofing for a free quote in Durham", canonical: `${origin}/contact/`, links: [...menu, "/old-offer/"] }) },
    };
  }

  it("rolls pages that share the same broken menu links into one finding, and keeps a page with different ones apart", async () => {
    const s = await serve(roofer);
    try {
      const r = await audit({ url: s.origin + "/", max: 20 });
      const broken = r.findings.filter((f) => f.id === "links.broken-internal");
      expect(broken).toHaveLength(2);
      const menu = broken.find((f) => new URL(f.url).pathname === "/");
      expect(menu?.data?.pagesTotal).toBe(2);
      expect((menu?.data?.pages as string[]).map((u) => new URL(u).pathname)).toEqual(["/", "/services/"]);
      expect(menu?.evidence).toContain("same broken links are on 2 crawled pages");
      const contact = broken.find((f) => new URL(f.url).pathname === "/contact/");
      expect(contact?.data?.total).toBe(3);

      const dead = r.findings.filter((f) => f.id === "http.not-200");
      expect(dead.map((f) => new URL(f.url).pathname).sort()).toEqual(["/old-offer/", "/project/loft-conversions/", "/project/roofing/"]);
      const roofing = dead.find((f) => f.url.endsWith("/project/roofing/"));
      expect(roofing?.data?.linkedFromTotal).toBe(3);
      expect(roofing?.evidence).toContain("3 crawled pages link to it");

      // The same dead page also answering at the other scheme (a site serving both http and https) is still one finding.
      const ctx = structuredClone(r.context);
      const twin = ctx.pages.find((p) => p.requestedUrl.endsWith("/project/roofing/"))!;
      ctx.pages.push({ ...twin, requestedUrl: twin.requestedUrl.replace("http://", "https://"), url: twin.url.replace("http://", "https://") });
      const notFound = httpChecks.find((c) => c.id === "http.not-200")!.run(ctx);
      const folded = notFound.filter((f) => f.url.includes("/project/roofing/"));
      expect(folded).toHaveLength(1);
      expect(folded[0].data?.variants).toHaveLength(2);
      expect(folded[0].evidence).toContain("also answers at https://");
    } finally {
      await s.close();
    }
  });
});

describe("small business checks", () => {
  type Knobs = { robots?: string; homeRobots?: string; footer?: string; extraPages?: Site };
  function trades(origin: string, o: Knobs = {}): Site {
    const footer = o.footer ?? "<footer><p>Smith Roofing, 4 Mill Lane, Durham DH1 3AB. Call 0191 496 0000</p></footer>";
    const body = (title: string, path: string, links: string[]) =>
      page({ title, canonical: `${origin}${path}`, links, robots: path === "/" ? o.homeRobots : undefined, h1: ["Roofing and guttering in Durham"] }).replace("</body>", `${footer}</body>`);
    return {
      "/robots.txt": { body: o.robots ?? `User-agent: *\nAllow: /\n` },
      "/": { body: body("Roofer in Durham, repairs and new roofs | Smith Roofing", "/", ["/services/", "/contact/", ...Object.keys(o.extraPages ?? {})]) },
      "/services/": { body: body("Roof repairs, guttering and fascias in Durham | Smith Roofing", "/services/", ["/"]) },
      "/contact/": { body: body("Contact Smith Roofing for a free roofing quote", "/contact/", ["/"]) },
      ...(o.extraPages ?? {}),
    };
  }
  async function run(o: Knobs = {}): Promise<CrawlResult> {
    const s = await serve((origin) => trades(origin, o));
    try {
      return await audit({ url: s.origin + "/", max: 20 });
    } finally {
      await s.close();
    }
  }

  it("reads phone numbers, postcodes, opening hours, tel: links and map links from the page", () => {
    const l = readLocal("Call 0191 496 0000 or +44 (0)7700 900123. Unit 4, Durham DH1 3AB. Open Mon - Fri 8am - 5pm. Order 1234 on 12 March 2020 for £1,200", true, false, null);
    expect(l.phones).toEqual(["0191 496 0000", "+44 (0)7700 900123"]);
    expect(l.postcodes).toEqual(["DH1 3AB"]);
    expect(l.hours).toBe(true);
    expect(readLocal("Prices from £45, est. 2014, invoice 1234 567 890", false, false, null).phones).toEqual([]);
  });

  it("treats a trades site as a local business: medium, the right type, and a draft filled in from the page", async () => {
    const r = await run();
    const org = r.findings.find((f) => f.id === "schema.home-missing-org");
    expect(org?.severity).toBe("medium");
    expect(org?.evidence).toContain("looks like a local business (phone 0191 496 0000, postcode DH1 3AB");
    expect(org?.data?.draft).toMatchObject({ "@type": "RoofingContractor", name: "Smith Roofing", telephone: "0191 496 0000", address: { postalCode: "DH1 3AB" } });
    expect(guessBusinessType({ title: "Hair and beauty in Leeds | Salon No 6", h1s: [], description: null } as never)).toBe("HairSalon");
    expect(guessBusinessType({ title: "Speciality coffee roasters | Bean Co", h1s: [], description: null } as never)).toBe("CafeOrCoffeeShop");
  });

  it("flags a phone number nobody can tap, and missing hours and map", async () => {
    const r = await run();
    expect(r.findings.find((f) => f.id === "local.phone-not-tappable")?.fix.recipe).toContain('href="tel:+441914960000"');
    // A roofer goes to the customer: a phone number is enough, so no hours or map advice.
    expect(ids(r)).not.toContain("local.contact-details-missing");
    const good = await run({
      footer: '<footer><p>Call <a href="tel:+441914960000">0191 496 0000</a>. Opening hours: Mon-Fri 8am-5pm. <a href="https://maps.app.goo.gl/abc">Find us on Google</a></p></footer>',
    });
    expect(ids(good)).not.toContain("local.phone-not-tappable");
    expect(ids(good)).not.toContain("local.contact-details-missing");
  });

  it("says nothing local about a site with no local signals", async () => {
    const r = await run({ footer: "<footer><p>Made with care.</p></footer>" });
    for (const id of ["local.phone-not-tappable", "local.contact-details-missing"]) expect(ids(r)).not.toContain(id);
    expect(r.findings.find((f) => f.id === "schema.home-missing-org")?.severity).toBe("low");
  });

  it("leads with a site hidden from Google, in the report, the to-do list and the web checker", async () => {
    const r = await run({ robots: "User-agent: *\nDisallow: /\n" });
    const f = r.findings.find((x) => x.id === "robots.site-blocked");
    expect(f?.severity).toBe("critical");
    const head = headlines(r).blocked;
    expect(head).toContain("Google cannot show your site at all");
    const md = renderPlainFixes(r);
    expect(md.indexOf("**Fix this first.**")).toBeLessThan(md.indexOf("## "));
    expect(renderReport(r)).toContain("> **Fix this first.**");
    expect(toWebReport(r, r.context.origin, { maxPages: 50, timeLimitMs: 60000 }).headlines?.blocked).toBe(head);
    const noindex = await run({ homeRobots: "noindex" });
    expect(noindex.findings.find((x) => x.id === "robots.site-blocked")?.evidence).toContain("home page tells search engines not to index it");
    expect(ids(await run())).not.toContain("robots.site-blocked");
  });

  it("says when only a page or two could be seen", async () => {
    const s = await serve((origin) => ({ "/": { body: page({ title: "Dog grooming in Hexham | Peppers Grooming", canonical: `${origin}/`, links: [] }) } }));
    try {
      const r = await audit({ url: s.origin + "/", max: 20 });
      expect(headlines(r).fewPages).toContain("We could only see 1 page");
      expect(renderPlainFixes(r)).toContain("**Only part of the site was checked.**");
    } finally {
      await s.close();
    }
    expect(headlines(await run()).fewPages).toBeNull();
  });

  it("finds leftover starter pages and numbered page addresses", async () => {
    const r = await run({
      extraPages: {
        "/hello-world/": { body: page({ title: "Hello world! | Smith Roofing", links: ["/"] }) },
        "/about-5/": { body: page({ title: "About us | Smith Roofing", links: ["/"] }) },
      },
    });
    const f = r.findings.find((x) => x.id === "content.leftover-template");
    expect(f?.severity).toBe("medium");
    expect((f?.data?.items as { url: string }[]).map((i) => new URL(i.url).pathname).sort()).toEqual(["/about-5/", "/hello-world/"]);
    expect(ids(await run())).not.toContain("content.leftover-template");
  });

  it("flags a free builder address, and only that", async () => {
    const r = await run();
    expect(ids(r)).not.toContain("local.free-subdomain");
    const check = localChecks.find((c) => c.id === "local.free-subdomain")!;
    const f = check.run({ ...r.context, origin: "https://peppers5.godaddysites.com" });
    expect(f[0]?.severity).toBe("medium");
    expect(f[0]?.evidence).toContain("free GoDaddy address");
    expect(check.run({ ...r.context, origin: "https://www.smithroofing.co.uk" })).toEqual([]);
  });

  it("puts optional items and small builder-owned items under Can wait, never a blocker", () => {
    const g = (id: string) => plainGuide(id);
    expect(isLater(g("ai.llms-txt-missing"), "low", "developer", "wordpress")).toBe(true);
    expect(isLater(g("images.dimensions-missing"), "low", "platform", "wix")).toBe(true);
    expect(isLater(g("images.dimensions-missing"), "low", "developer", "wordpress")).toBe(false);
    expect(isLater(g("meta.description.missing"), "medium", "you", "wix")).toBe(false);
    expect(isLater(g("schema.page-missing"), "high", "developer", "wix")).toBe(false);
  });
});

describe("lessons from the live re-run", () => {
  it("does not glue neighbouring elements together, and reads numbers from tel: links", () => {
    const html = `<html><body><p>Unit 4, Mill Lane, Norfolk</p><p>NR8 6AF</p><div>Office 01603 868361</div><div>Mobile 07700 900123</div><a href="tel:+441603868361">Call</a></body></html>`;
    const l = parsePage(html, "https://example.com/").local!;
    expect(l.postcodes).toEqual(["NR8 6AF"]);
    expect(l.phones[0]).toBe("+441603868361");
    expect(l.phones).toContain("01603 868361");
    expect(l.tel).toBe(true);
  });

  it("puts the labelled business number before a mobile", () => {
    expect(readLocal("Ask for Dave on 07700 900123. Tel: 0191 496 0000", false, false, null).phones).toEqual(["0191 496 0000", "07700 900123"]);
  });

  it("does not take aftercare advice for opening hours", () => {
    expect(readLocal("Avoid exercise for 24 hours after treatment.", false, false, null).hours).toBe(false);
    expect(readLocal("We are open 24 hours for emergencies", false, false, null).hours).toBe(true);
    expect(readLocal("Business Hours: Monday - Friday, 8 AM - 4 PM", false, false, null).hours).toBe(true);
  });

  it("sees builder map widgets and Get directions buttons", () => {
    expect(parsePage(`<html><body><script src="https://maps.googleapis.com/maps/api/js"></script></body></html>`, "https://example.com/").local?.mapsLink).toBe(true);
    expect(parsePage(`<html><body><a href="/x">Get directions</a></body></html>`, "https://example.com/").local?.mapsLink).toBe(true);
    expect(parsePage(`<html><body><p>Find us in town</p></body></html>`, "https://example.com/").local?.mapsLink).toBe(false);
  });

  it("flags builder placeholders: Double-click to edit, a Mysite title, tel:+10000000000", () => {
    const p = parsePage(`<html><body><p>Double-click to edit this text.</p><a href="tel:+10000000000">Call</a></body></html>`, "https://example.com/").local!;
    expect(p.lorem).toBe(true);
    expect(p.telPlaceholder).toBe(true);
    expect(p.tel).toBe(false);
  });

  it("takes the business name from the part of the title every page shares", async () => {
    const s = await serve((origin) => ({
      "/": { body: page({ title: "Roofing and Conversions | JW Smith Roofing", canonical: `${origin}/`, links: ["/a/", "/b/"] }) },
      "/a/": { body: page({ title: "Guttering in Durham | JW Smith Roofing", links: ["/"] }) },
      "/b/": { body: page({ title: "Contact us | JW Smith Roofing", links: ["/"] }) },
    }));
    try {
      const r = await audit({ url: s.origin + "/", max: 10 });
      expect(businessName(r.context)).toBe("JW Smith Roofing");
    } finally {
      await s.close();
    }
  });

  it("crawls the contact page even when the sitemap fills the page budget", async () => {
    const s = await serve((origin) => {
      const urls = Array.from({ length: 30 }, (_, i) => `/products/p${i}/`);
      const site: Site = {
        "/sitemap.xml": { body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${origin}${u}</loc></url>`).join("")}</urlset>` },
        "/robots.txt": { body: `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n` },
        "/": { body: page({ title: "Coffee roasters in North Yorkshire | Bean Co", canonical: `${origin}/`, links: ["/pages/contact/", ...urls.slice(0, 3)] }) },
        "/pages/contact/": { body: page({ title: "Contact | Bean Co", links: ["/"] }).replace("</body>", "<p>Phone: 01609 765034. Business Hours: Monday - Friday, 8 AM - 4 PM</p></body>") },
      };
      for (const u of urls) site[u] = { body: page({ title: `Coffee ${u} | Bean Co`, links: ["/"] }) };
      return site;
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 15 });
      expect(r.context.pages.some((p) => p.url.endsWith("/pages/contact/"))).toBe(true);
      // Phone and hours were on the contact page, so only the map is still missing.
      expect(r.findings.find((f) => f.id === "local.contact-details-missing")?.data?.missing).toEqual(["a link to your Google Business Profile or map"]);
    } finally {
      await s.close();
    }
  });

  it("flags business markup whose postcode the pages do not show", async () => {
    const ld = { "@context": "https://schema.org", "@type": "CafeOrCoffeeShop", name: "Bean Co", address: { "@type": "PostalAddress", postalCode: "DL6 2LG" } };
    const r = await checkBoth(ld);
    expect(ids(r)).not.toContain("local.nap-mismatch");
    const s = await serve((origin) => {
      const base = site(origin, ld);
      return { ...base, "/about/": { body: (base["/about/"].body as string).replace("</body>", "<footer>Unit 2, Thornaby TS17 9PP</footer></body>") } };
    });
    try {
      const moved = await audit({ url: s.origin + "/", max: 10 });
      const f = moved.findings.find((x) => x.id === "local.nap-mismatch");
      expect(f?.evidence).toContain("postcode DL6 2LG, but the pages show TS17 9PP");
    } finally {
      await s.close();
    }
  });

  it("blames robots.txt, not scripts, when robots.txt stopped the crawl", async () => {
    const s = await serve((origin) => ({
      "/robots.txt": { body: "User-agent: *\nDisallow: /\n" },
      "/": { body: page({ title: "Hair salon in Newcastle | Salon", canonical: `${origin}/`, links: ["/prices/", "/contact/"] }) },
    }));
    try {
      const r = await audit({ url: s.origin + "/", max: 10 });
      expect(headlines(r).fewPages).toContain("because your robots.txt asks crawlers like ours to stay out");
    } finally {
      await s.close();
    }
  });
});

describe("lessons from the second live re-run", () => {
  it("reads Get directions buttons one by one and knows GoDaddy's map", () => {
    expect(parsePage(`<html><body><a href="tel:07772301640">07772301640</a><a href="/d">Get directions</a><a href="/p">Privacy Policy</a></body></html>`, "https://example.com/").local?.mapsLink).toBe(true);
    expect(parsePage(`<html><body><div data-aid="CONTACT_MAP_REND"></div></body></html>`, "https://example.com/").local?.mapsLink).toBe(true);
  });

  it("ignores text only the builder's editor shows", () => {
    expect(parsePage(`<html><body><footer><div class="sqs-blockStatus">Double-click to edit this block</div><p>Bean Co</p></footer></body></html>`, "https://example.com/").local?.lorem).toBe(false);
  });

  it("reads hours written without a weekday", () => {
    expect(readLocal("Hours: Open today 08:00 – 17:00, By appointment only", false, false, null).hours).toBe(true);
  });
});
