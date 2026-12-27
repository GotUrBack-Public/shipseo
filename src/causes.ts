import type { Finding } from "./types.js";

/**
 * Why a finding matters, in the order an audit should be read. Suggested on r/TechSEO (December 2026):
 * the "stops indexing" group is usually small, so a 600 page audit becomes usable when it comes first.
 *
 * - blocks: stops pages being crawled, found or indexed at all
 * - signals: sends search engines duplicate, wrong or conflicting signals (canonicals, hreflang, redirects, sitemap accuracy)
 * - appearance: changes how pages show up in results and AI answers (titles, snippets, schema, social cards)
 * - polish: housekeeping, rarely worth a change on its own
 */
export type Cause = "blocks" | "signals" | "appearance" | "polish";

export const CAUSES: Cause[] = ["blocks", "signals", "appearance", "polish"];

export const CAUSE_RANK: Record<Cause, number> = { blocks: 0, signals: 1, appearance: 2, polish: 3 };

export const CAUSE_LABEL: Record<Cause, string> = {
  blocks: "Stops pages being found or indexed",
  signals: "Mixed or wrong signals",
  appearance: "How you show up in results",
  polish: "Housekeeping",
};

export const CAUSE_SHORT: Record<Cause, string> = {
  blocks: "Stops indexing",
  signals: "Mixed signals",
  appearance: "How you show up",
  polish: "Housekeeping",
};

export const CAUSE_WHY: Record<Cause, string> = {
  blocks: "Search engines or AI assistants cannot reach, read or index these pages. Nothing else matters for a page until this is fixed.",
  signals: "Search engines can reach the pages but get told different things: which URL is the real one, which language is which, where pages moved. They pick for you, often wrongly.",
  appearance: "The pages are indexed. These decide what people see: the title, the snippet, the rich result, the card when the page is shared.",
  polish: "Worth tidying when you are in there anyway. Rarely moves anything on its own.",
};

const BY_ID: Record<string, Cause> = {
  // Stops crawling or indexing
  "http.not-200": "blocks",
  "robots.site-blocked": "blocks",
  "robots.blocked-in-sitemap": "blocks",
  "robots.noindex-conflict": "blocks",
  "robots.sitemap-404": "blocks",
  "sitemap.missing": "blocks",
  "sitemap.invalid": "blocks",
  "sitemap.curly-quotes": "blocks",
  "links.broken-internal": "blocks",
  "html.thin-server-html": "blocks",
  "ai.bots-blocked": "blocks",
  "ai.bots-blocked-at-edge": "blocks",
  "ai.pages-blocked-for-ai": "blocks",
  "shipseo.check-error": "blocks",
  // Duplicate, wrong or conflicting signals
  "robots.noindex-in-sitemap": "signals",
  "http.redirect-chain": "signals",
  "http.mixed-host": "signals",
  "http.origin-redirect": "signals",
  "links.redirected-internal": "signals",
  "sitemap.orphan": "signals",
  "sitemap.lastmod-format": "signals",
  "title.duplicate": "signals",
  "meta.description.duplicate": "signals",
  "html.lang-missing": "signals",
  "local.free-subdomain": "signals",
  "local.nap-mismatch": "signals",
  // How pages appear
  "title.missing": "appearance",
  "title.generic": "appearance",
  "meta.description.missing": "appearance",
  "h1.missing": "appearance",
  "local.phone-not-tappable": "appearance",
  "local.contact-details-missing": "appearance",
  "content.leftover-template": "appearance",
  "html.viewport-missing": "appearance",
  "images.alt-missing": "appearance",
  "ai.snippet-blocked": "appearance",
  "ai.training-bots-blocked": "appearance",
  // Housekeeping
  "images.dimensions-missing": "polish",
  "h1.multiple": "polish",
  "title.length": "polish",
  "meta.description.length": "polish",
  "robots.no-sitemap-directive": "polish",
  "sitemap.no-lastmod": "polish",
  "ai.llms-txt-thin": "polish",
  "schema.org-no-sameas": "polish",
  "schema.missing-context": "polish",
};

const BY_PREFIX: [string, Cause][] = [
  ["canonical.", "signals"],
  ["hreflang.", "signals"],
  ["robots.", "blocks"],
  ["sitemap.", "signals"],
  ["http.", "signals"],
  ["links.", "signals"],
  ["images.", "polish"],
];

/** The cause group for a check id. New checks fall back by prefix, then to "appearance". */
export function causeOf(id: string): Cause {
  return BY_ID[id] ?? BY_PREFIX.find(([p]) => id.startsWith(p))?.[1] ?? "appearance";
}

/** Count distinct checks per cause. */
export function causeCounts(findings: Finding[]): Record<Cause, number> {
  const ids: Record<Cause, Set<string>> = { blocks: new Set(), signals: new Set(), appearance: new Set(), polish: new Set() };
  for (const f of findings) ids[causeOf(f.id)].add(f.id);
  return { blocks: ids.blocks.size, signals: ids.signals.size, appearance: ids.appearance.size, polish: ids.polish.size };
}

/** Every known id with its cause: shipped to the web checker in fix-guides.json. */
export function causeTable(ids: string[]): Record<string, Cause> {
  return Object.fromEntries(ids.map((id) => [id, causeOf(id)]));
}
