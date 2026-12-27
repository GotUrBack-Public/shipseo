import { describe, expect, it } from "vitest";
import { limitHtml, MAX_DEPTH, parsePage, renderReport } from "../src/index.js";
import { audit } from "../src/index.js";
import { serve } from "./helpers/server.js";

const shell = (body: string) => `<!doctype html><html lang="en"><head><title>Limits test page</title></head><body>${body}</body></html>`;

describe("limitHtml", () => {
  it("leaves ordinary pages alone", () => {
    const html = shell(`<header><nav><ul>${"<li><a href='/x'>X</a>".repeat(200)}</ul></nav></header><main>${"<p>Text".repeat(500)}<table>${"<tr><td>a<td>b".repeat(300)}</table></main><script>if (a < b) { x = "<div><div>"; }</script>`);
    expect(limitHtml(html)).toEqual({ html });
  });

  it("cuts pathological nesting before the parser sees it", () => {
    const html = shell("<div>".repeat(50_000) + "deep" + "</div>".repeat(50_000));
    const r = limitHtml(html);
    expect(r.limited).toMatch(new RegExp(`nested more than ${MAX_DEPTH} deep`));
    expect(r.html.length).toBeLessThan(html.length);
  });

  it("is not fooled by stray close tags", () => {
    const html = shell("<div></span>".repeat(1000));
    expect(limitHtml(html).limited).toMatch(/nested more than/);
  });

  it("cuts very wide pages", () => {
    const html = shell("<b>x</b>".repeat(150_000));
    expect(limitHtml(html).limited).toMatch(/more than 100,000 elements/);
  });

  it("skips script and comment content, in any case", () => {
    const html = shell(`<SCRIPT>${"<div>".repeat(5000)}</ScRiPt><!-- ${"<div>".repeat(5000)} --><p>ok`);
    expect(limitHtml(html).limited).toBeUndefined();
  });

  it("keeps a page with non-ASCII text intact", () => {
    const html = shell(`<p>İstanbul café</p><script>var s = "İİİ";</script><div><div>after</div></div>`);
    expect(limitHtml(html)).toEqual({ html });
  });
});

describe("parsePage with hostile HTML", () => {
  it("parses a 50,000-deep page quickly and says it was cut", () => {
    const html = shell("<h1>Title</h1>" + "<div>".repeat(50_000) + "x" + "</div>".repeat(50_000));
    const started = Date.now();
    const p = parsePage(html, "https://x.test/");
    expect(Date.now() - started).toBeLessThan(3000);
    expect(p.parseLimited).toMatch(/nested more than/);
    expect(p.h1s).toEqual(["Title"]);
  });

  it("reports the cut in report.md", async () => {
    const s = await serve({ "/": { body: shell("<h1>Hi</h1>" + "<div>".repeat(2000) + "</div>".repeat(2000)) } });
    try {
      const r = await audit({ url: s.origin + "/", max: 2 });
      expect(r.context.pages[0].parseLimited).toBeDefined();
      expect(renderReport(r)).toContain("Not every page was read in full.");
    } finally {
      await s.close();
    }
  }, 20000);
});
