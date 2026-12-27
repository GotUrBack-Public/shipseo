import { decidingRule } from "../robots.js";
import type { Check, Finding } from "../types.js";
import { finding, hasNoindex, htmlPages, isPagination, pageFinding, saysNoindex, trimUrl } from "./helpers.js";

export const indexingChecks: Check[] = [
  {
    id: "robots.noindex-in-sitemap",
    run(ctx) {
      return htmlPages(ctx)
        .filter((p) => p.inSitemap && hasNoindex(p))
        .map((p) =>
          pageFinding(
            p,
            "robots.noindex-in-sitemap",
            "critical",
            `Listed in the sitemap but carries noindex (${[p.robotsMeta, p.googlebotMeta, p.xRobotsTag].find(saysNoindex)})`,
            {
              kind: "robots",
              recipe: "If the page should rank, remove the noindex. If it should not, remove it from the sitemap. Never both.",
              safe: false,
            },
            "Re-crawl: page is either indexable or absent from the sitemap",
            { robotsMeta: p.robotsMeta, xRobotsTag: p.xRobotsTag },
          ),
        );
    },
  },
  {
    // Suggested on r/TechSEO: the meta tag and the header can disagree, and Google follows the stricter one.
    id: "robots.noindex-conflict",
    run(ctx) {
      const out: Finding[] = [];
      for (const p of htmlPages(ctx)) {
        const sources = [
          { name: "robots meta tag", value: p.robotsMeta },
          { name: "googlebot meta tag", value: p.googlebotMeta ?? null },
          { name: "X-Robots-Tag header", value: p.xRobotsTag },
        ].filter((s): s is { name: string; value: string } => !!s.value && !!s.value.trim());
        const blocking = sources.filter((s) => saysNoindex(s.value));
        // A source that names index or all outright is asking for the page to be indexed.
        const allowing = sources.filter((s) => !saysNoindex(s.value) && /\b(index|all)\b/i.test(s.value));
        if (!blocking.length || !allowing.length) continue;
        const show = (s: { name: string; value: string }) => `${s.name} says "${s.value}"`;
        out.push(
          pageFinding(
            p,
            "robots.noindex-conflict",
            p.inSitemap ? "high" : "medium",
            `Signals disagree: ${[...allowing, ...blocking].map(show).join(", ")}. The ${blocking.map((s) => s.name).join(" and ")} win${blocking.length > 1 ? "" : "s"}, because Google follows the stricter signal, so this page is not indexed${p.inSitemap ? ", although the sitemap lists it" : ""}. If the noindex is deliberate, make the others say so too`,
            {
              kind: "robots",
              recipe: `Decide whether the page should rank, then make every signal say the same. To index it, remove noindex from the ${blocking.map((s) => s.name).join(" and ")}. To keep it out, change the ${allowing.map((s) => s.name).join(" and ")} to noindex${p.inSitemap ? " and drop it from the sitemap" : ""}.`,
              safe: false,
            },
            "Re-crawl: the robots meta tags and the X-Robots-Tag header agree",
            {
              robotsMeta: p.robotsMeta,
              googlebotMeta: p.googlebotMeta ?? null,
              xRobotsTag: p.xRobotsTag,
              blocking: blocking.map((s) => s.name),
              allowing: allowing.map((s) => s.name),
              // What Google does with the page: the stricter signal wins.
              winner: { signals: blocking.map((s) => s.name), effect: "noindex" },
            },
          ),
        );
      }
      // robots.txt cannot noindex: Google stopped reading Noindex lines there in September 2019.
      if (ctx.robots.found) {
        const lines = ctx.robots.raw.split(/\r?\n/).map((l) => l.replace(/#.*$/, "").trim()).filter((l) => /^noindex\s*:/i.test(l));
        if (lines.length) {
          out.push(
            finding(
              "robots.noindex-conflict",
              "high",
              `${ctx.origin}/robots.txt`,
              `robots.txt has ${lines.length} Noindex line${lines.length === 1 ? "" : "s"} (${lines.slice(0, 3).join("; ")}). Google has ignored these since September 2019, so those pages can still be indexed`,
              {
                kind: "robots",
                recipe: "Move each Noindex rule to a robots meta tag or an X-Robots-Tag header on the pages themselves, then delete the Noindex lines from robots.txt.",
                safe: false,
              },
              "Re-crawl: robots.txt has no Noindex lines and the pages carry noindex themselves",
              { lines },
            ),
          );
        }
      }
      return out;
    },
  },
  {
    id: "robots.blocked-in-sitemap",
    run(ctx) {
      if (!ctx.robots.found) return [];
      // One finding per Disallow rule, not per URL: a single rule can cover thousands of sitemap entries.
      const byRule = new Map<string, string[]>();
      for (const u of ctx.sitemap.urls) {
        const d = decidingRule(ctx.robots, u, "googlebot");
        if (!d || d.allow) continue;
        const arr = byRule.get(d.rule) ?? [];
        arr.push(u);
        byRule.set(d.rule, arr);
      }
      return [...byRule.entries()].map(([rule, urls]) => {
        const sorted = [...urls].sort();
        return finding(
          "robots.blocked-in-sitemap",
          "critical",
          sorted[0],
          `${urls.length} sitemap URL${urls.length === 1 ? " is" : "s are"} disallowed for Googlebot by "Disallow: ${rule}", e.g. ${sorted.slice(0, 3).join(", ")}`,
          { kind: "robots", recipe: `Either remove or narrow "Disallow: ${rule}" in robots.txt, or stop listing those URLs in the sitemap. Google cannot index pages it may not crawl.`, safe: false },
          "Re-crawl: no sitemap URL is disallowed by robots.txt",
          { rule, count: urls.length, urls: sorted.slice(0, 50) },
        );
      });
    },
  },
  {
    id: "robots.no-sitemap-directive",
    run(ctx) {
      if (!ctx.robots.found || ctx.robots.sitemaps.length) return [];
      const sm = ctx.sitemap.source ?? new URL("/sitemap.xml", ctx.origin).toString();
      return [
        finding(
          "robots.no-sitemap-directive",
          "low",
          new URL("/robots.txt", ctx.origin).toString(),
          "robots.txt has no Sitemap: line",
          { kind: "robots", recipe: `Append "Sitemap: ${sm}" to robots.txt.`, safe: true },
          "Re-crawl: robots.txt contains a Sitemap: line pointing at a valid sitemap",
        ),
      ];
    },
  },
  {
    id: "robots.sitemap-404",
    run(ctx) {
      return ctx.robots.sitemaps
        .filter((u) => ctx.sitemap.statuses[u] !== undefined && ctx.sitemap.statuses[u] !== 200)
        .map((u) =>
          finding(
            "robots.sitemap-404",
            "medium",
            new URL("/robots.txt", ctx.origin).toString(),
            `robots.txt declares Sitemap: ${u}, which returns ${ctx.sitemap.statuses[u] || "no response"}`,
            { kind: "robots", recipe: "Fix the Sitemap: line to point at the sitemap that exists, or publish the sitemap at the declared URL.", safe: true },
            "Re-crawl: every Sitemap: URL in robots.txt returns 200",
            { sitemap: u, status: ctx.sitemap.statuses[u] },
          ),
        );
    },
  },
  {
    id: "sitemap.missing",
    run(ctx) {
      if (ctx.sitemap.found) return [];
      return [
        finding(
          "sitemap.missing",
          "high",
          new URL("/sitemap.xml", ctx.origin).toString(),
          `No sitemap found. Tried: ${ctx.sitemap.urlsTried.join(", ")}`,
          {
            kind: "sitemap",
            recipe: "Generate an XML sitemap listing every indexable 200 URL with its canonical form, serve it at /sitemap.xml and reference it from robots.txt.",
            safe: true,
          },
          "Re-crawl: sitemap found, valid XML, lists the crawled pages",
        ),
      ];
    },
  },
  {
    id: "sitemap.invalid",
    run(ctx) {
      if (!ctx.sitemap.found || ctx.sitemap.valid) return [];
      return [
        finding(
          "sitemap.invalid",
          "high",
          ctx.sitemap.source!,
          `Sitemap is not valid: ${ctx.sitemap.error}`,
          { kind: "sitemap", recipe: "Serve well-formed XML with a <urlset> or <sitemapindex> root and one <loc> per URL.", safe: true },
          "Re-crawl: sitemap parses and yields URLs",
        ),
      ];
    },
  },
  {
    id: "sitemap.no-lastmod",
    run(ctx) {
      if (!ctx.sitemap.valid || ctx.sitemap.urlCount === 0 || ctx.sitemap.lastmodCount > 0) return [];
      return [
        finding(
          "sitemap.no-lastmod",
          "low",
          ctx.sitemap.source!,
          `Sitemap lists ${ctx.sitemap.urlCount} URLs with no <lastmod> on any of them`,
          {
            kind: "sitemap",
            recipe: "Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it.",
            safe: true,
          },
          "Re-crawl: sitemap entries carry <lastmod>",
          { urlCount: ctx.sitemap.urlCount },
        ),
      ];
    },
  },
  {
    id: "sitemap.lastmod-format",
    run(ctx) {
      const q = ctx.sitemap.quality;
      if (!ctx.sitemap.valid || !q || q.lastmodInvalid === 0) return [];
      const all = q.lastmodInvalid >= ctx.sitemap.lastmodCount;
      return [
        finding(
          "sitemap.lastmod-format",
          "low",
          ctx.sitemap.source!,
          `${all ? "Every" : `${q.lastmodInvalid} of ${ctx.sitemap.lastmodCount}`} <lastmod> value${q.lastmodInvalid === 1 ? " is" : "s are"} not in W3C Datetime format, e.g. "${q.lastmodExamples[0]}". Search engines ignore a lastmod they cannot read.`,
          {
            kind: "sitemap",
            recipe: 'Write <lastmod> as a date (2026-12-20) or a full date and time with a time zone (2026-12-20T09:30:00+00:00 or 2026-12-20T09:30:00Z). A time with no time zone, or a space instead of the T, is not valid.',
            safe: true,
          },
          "Re-crawl: every <lastmod> matches W3C Datetime",
          { invalid: q.lastmodInvalid, lastmodCount: ctx.sitemap.lastmodCount, examples: q.lastmodExamples },
        ),
      ];
    },
  },
  {
    id: "sitemap.curly-quotes",
    run(ctx) {
      const q = ctx.sitemap.quality;
      if (!ctx.sitemap.found || !q || q.curlyInMarkup + q.curlyInLoc === 0) return [];
      const where = [
        q.curlyInMarkup ? `${q.curlyInMarkup} tag${q.curlyInMarkup === 1 ? "" : "s"}` : "",
        q.curlyInLoc ? `${q.curlyInLoc} URL${q.curlyInLoc === 1 ? "" : "s"}` : "",
      ].filter(Boolean).join(" and ");
      return [
        finding(
          "sitemap.curly-quotes",
          // Curly quotes around an attribute make the file invalid XML; strict readers reject the whole sitemap.
          q.curlyInMarkup ? "high" : "medium",
          q.curlyFiles[0] ?? ctx.sitemap.source!,
          `Curly quotes (“ ” ‘ ’) in ${where} of the sitemap, e.g. ${q.curlyExamples[0]}. XML needs straight quotes (" or ').`,
          {
            kind: "sitemap",
            recipe: 'Replace every curly quote in the sitemap with a straight one ("), usually in the xmlns or version attributes. This happens when the file is edited or pasted through a word processor; edit it in a plain text editor or regenerate it.',
            safe: true,
          },
          "Re-crawl: the sitemap contains no curly quotes and parses as XML",
          { inMarkup: q.curlyInMarkup, inLoc: q.curlyInLoc, examples: q.curlyExamples, files: q.curlyFiles },
        ),
      ];
    },
  },
  {
    id: "sitemap.orphan",
    run(ctx) {
      if (!ctx.sitemap.valid) return [];
      const set = new Set(ctx.sitemap.urls.map(trimUrl));
      return htmlPages(ctx)
        .filter(
          (p) =>
            !set.has(trimUrl(p.url)) &&
            !hasNoindex(p) &&
            !isPagination(p.url) &&
            (!p.canonical || trimUrl(p.canonical) === trimUrl(p.url)),
        )
        .map((p) =>
          pageFinding(
            p,
            "sitemap.orphan",
            "low",
            "Indexable page reachable by crawl but not listed in the sitemap",
            { kind: "sitemap", recipe: "Add the URL to the sitemap, or noindex it if it should not rank.", safe: true },
            "Re-crawl: URL appears in the sitemap",
          ),
        );
    },
  },
];
