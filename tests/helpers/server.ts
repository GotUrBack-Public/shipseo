import { createServer, type Server } from "node:http";

export interface Route {
  status?: number;
  headers?: Record<string, string>;
  body?: string;
}

export type Site = Record<string, Route>;

export interface Running {
  origin: string;
  close: () => Promise<void>;
  server: Server;
}

/**
 * Serve an in-memory site. Pass a function to receive the origin before the routes are built,
 * so fixtures can use absolute URLs. Paths are matched exactly, then with the trailing slash toggled.
 */
export async function serve(siteOrFactory: Site | ((origin: string) => Site), onRequest?: (path: string) => void): Promise<Running> {
  let site: Site = {};
  const server = createServer((req, res) => {
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    onRequest?.(path);
    const route = site[path] ?? site[path.endsWith("/") ? path.slice(0, -1) : path + "/"];
    if (!route) {
      res.writeHead(404, { "content-type": "text/html" });
      res.end("<html><head><title>Not found</title></head><body>404</body></html>");
      return;
    }
    res.writeHead(route.status ?? 200, {
      "content-type": path.endsWith(".xml") ? "application/xml" : path.endsWith(".txt") ? "text/plain" : "text/html; charset=utf-8",
      ...(route.headers ?? {}),
    });
    res.end(route.body ?? "");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  const origin = `http://127.0.0.1:${port}`;
  site = typeof siteOrFactory === "function" ? siteOrFactory(origin) : siteOrFactory;
  return { origin, server, close: () => new Promise((resolve) => server.close(() => resolve())) };
}

export function page(opts: {
  title?: string | null;
  description?: string | null;
  h1?: string[] | null;
  canonical?: string | null;
  robots?: string;
  lang?: string | null;
  viewport?: boolean;
  og?: boolean;
  jsonLd?: string[];
  links?: string[];
  images?: string[];
  words?: number;
  ogImage?: string;
  hreflang?: { lang: string; href: string }[];
  /** h2 headings, placed after the body text */
  h2?: string[];
  /** Raw HTML appended to the body (prices, buttons) */
  html?: string[];
}): string {
  const head: string[] = [];
  if (opts.title !== null) head.push(`<title>${opts.title ?? "A sensible page title for testing | Brand"}</title>`);
  if (opts.description !== null)
    head.push(`<meta name="description" content="${opts.description ?? "A sensible description long enough to pass the length check and specific to this page."}">`);
  if (opts.canonical) head.push(`<link rel="canonical" href="${opts.canonical}">`);
  if (opts.robots) head.push(`<meta name="robots" content="${opts.robots}">`);
  if (opts.viewport !== false) head.push(`<meta name="viewport" content="width=device-width, initial-scale=1">`);
  if (opts.og !== false) {
    head.push(`<meta property="og:title" content="OG title">`);
    head.push(`<meta property="og:description" content="OG description">`);
    head.push(`<meta property="og:image" content="${opts.ogImage ?? "https://example.com/og.png"}">`);
  }
  for (const j of opts.jsonLd ?? []) head.push(`<script type="application/ld+json">${j}</script>`);
  const h1s = opts.h1 === null ? [] : (opts.h1 ?? ["Heading"]);
  const body: string[] = h1s.map((h) => `<h1>${h}</h1>`);
  const words = opts.words ?? 250;
  body.push(`<p>${Array.from({ length: words }, (_, i) => `word${i}`).join(" ")}</p>`);
  for (const h of opts.h2 ?? []) body.push(`<h2>${h}</h2><p>A short section under this heading.</p>`);
  for (const l of opts.links ?? []) body.push(`<a href="${l}">link</a>`);
  for (const img of opts.images ?? []) body.push(img);
  for (const h of opts.html ?? []) body.push(h);
  for (const h of opts.hreflang ?? []) head.push(`<link rel="alternate" hreflang="${h.lang}" href="${h.href}">`);
  const langAttr = opts.lang === null ? "" : ` lang="${opts.lang ?? "en-GB"}"`;
  return `<!doctype html><html${langAttr}><head><meta charset="utf-8">${head.join("")}</head><body>${body.join("")}</body></html>`;
}
