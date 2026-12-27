/**
 * Local before and after proof for the December 2026 Reddit feedback (ShipSEO 1.1.0).
 *
 * Serves a small plumbing-business site with problems in every cause group, crawls it with a Search
 * Console export alongside, fixes the site, crawls again, and writes both reports and the diff to
 * docs/proof/feedback/local/. Run: npx tsx scripts/proof-feedback.ts
 */
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { audit, renderReport } from "../src/index.js";
import { diff } from "../src/diff.js";
import { renderPlainFixes } from "../src/plain.js";
import { page, serve, type Site } from "../tests/helpers/server.js";

const OUT = join(import.meta.dirname, "..", "docs", "proof", "feedback", "local");
const SHOWN = "https://smith-plumbing.example";

export function site(origin: string, fixed: boolean): Site {
  const urls = ["/", "/services/", "/about/", "/contact/"];
  const lastmod = fixed ? "2026-12-01T09:00:00+00:00" : "2026-12-01T09:00:00";
  const img = fixed ? '<img src="/van.jpg" alt="Our van outside a job in Headingley" width="800" height="533">' : '<img src="/van.jpg" alt="Our van outside a job in Headingley">';
  const services = page({
    title: "Boiler repair, bathrooms and leaks in Leeds | Smith Plumbing",
    description: "Emergency leaks, boiler repairs and full bathroom fits across Leeds, with fixed prices agreed before we start.",
    canonical: `${origin}/services/`,
    links: ["/", "/contact/"],
  }).replace("</head>", '<meta name="robots" content="index, follow"></head>');
  return {
    "/robots.txt": { body: `User-agent: *\nAllow: /\n${fixed ? "" : "Noindex: /quote/\n"}\nSitemap: ${origin}/sitemap.xml\n` },
    "/sitemap.xml": {
      body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${origin}${u}</loc><lastmod>${lastmod}</lastmod></url>`).join("")}</urlset>`,
    },
    "/": {
      body: page({
        title: "Smith Plumbing: family plumbers in Leeds since 1998",
        description: "Family-run plumbers covering Leeds and Bradford. Boilers, bathrooms and emergency call-outs, seven days a week.",
        canonical: `${origin}/`,
        links: ["/services/", "/about/", "/contact/"],
        images: [img],
      }),
    },
    // The theme sets index, follow in the page; a hosting rule left over from the staging site adds a noindex header.
    "/services/": { body: services, ...(fixed ? {} : { headers: { "X-Robots-Tag": "noindex" } }) },
    "/about/": {
      body: page({
        title: "About Smith Plumbing, three generations of Leeds plumbers",
        description: "Who we are, how we price jobs and the Gas Safe engineers who will turn up at your door.",
        canonical: `${origin}/about/`,
        links: ["/", fixed ? "/services/" : "/old-prices/"],
      }),
    },
    "/contact/": {
      body: page({
        title: "Contact Smith Plumbing for a free quote in Leeds",
        description: fixed ? "Call, text or email for a free fixed-price quote. Emergency call-outs answered day and night." : null,
        canonical: `${origin}/contact/`,
        links: ["/"],
      }),
    },
  };
}

/** A Search Console Pages.csv for the fixture, in the export's own column names. */
function gscExport(origin: string): string {
  const dir = mkdtempSync(join(tmpdir(), "shipseo-gsc-"));
  const rows: [string, number, number, string, number][] = [
    ["/", 410, 9800, "4.18%", 3.2],
    ["/services/", 0, 0, "0%", 0],
    ["/contact/", 64, 2100, "3.05%", 6.4],
    ["/about/", 22, 1300, "1.69%", 9.1],
  ];
  writeFileSync(join(dir, "Pages.csv"), ["Top pages,Clicks,Impressions,CTR,Position", ...rows.filter((r) => r[2]).map(([p, c, i, ctr, pos]) => `${origin}${p},${c},${i},${ctr},${pos}`)].join("\n"));
  return dir;
}

async function run(fixed: boolean) {
  const s = await serve((origin) => site(origin, fixed));
  try {
    const r = await audit({ url: s.origin + "/", max: 50, env: { SHIPSEO_GSC_FILE: gscExport(s.origin) } });
    return { r, origin: s.origin };
  } finally {
    await s.close();
  }
}

const clean = (text: string, origin: string) =>
  text
    .split(origin)
    .join(SHOWN)
    .replace(/127\.0\.0\.1(:\d+)?/g, "smith-plumbing.example")
    .replace(/in \d+\.\ds on \d{4}-\d\d-\d\d \d\d:\d\d UTC/g, "on 20 December 2026");

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const before = await run(false);
  const after = await run(true);
  // The two crawls ran on different ports: give the after crawl the before origin so the diff lines up.
  const rebased = JSON.parse(JSON.stringify(after.r).split(after.origin).join(before.origin));
  const d = diff(before.r, rebased);

  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "before-report.md"), clean(renderReport(before.r), before.origin));
  writeFileSync(join(OUT, "after-report.md"), clean(renderReport(after.r), after.origin));
  writeFileSync(join(OUT, "before-fixes.md"), clean(renderPlainFixes(before.r), before.origin));
  const summary = {
    before: before.r.findings.map((f) => `${f.id} ${f.url}`),
    after: rebased.findings.map((f: { id: string; url: string }) => `${f.id} ${f.url}`),
    fixed: d.fixed.map((f) => `${f.id} ${f.url}`),
    stillOpen: d.stillOpen.map((f) => `${f.id} ${f.url}`),
    new: d.new.map((f) => `${f.id} ${f.url}`),
    notRechecked: d.notRechecked.map((f) => `${f.id} ${f.url}`),
  };
  writeFileSync(join(OUT, "diff.json"), clean(JSON.stringify(summary, null, 2), before.origin) + "\n");
  console.log(clean(JSON.stringify(summary, null, 2), before.origin));
}
