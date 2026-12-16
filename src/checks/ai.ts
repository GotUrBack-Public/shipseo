import { isAllowed, isFullyBlocked } from "../robots.js";
import type { Check, PageData, RobotsTxt } from "../types.js";
import { finding, indexablePages, isHome, pageFinding } from "./helpers.js";

/**
 * AI crawler tokens as their operators document them (checked December 2026).
 * search: builds the index an AI answer engine cites from, or fetches a page when a user asks about it.
 * training: collects text for model training. Blocking these is a legitimate choice, but it keeps the site
 * out of what a model "knows" without searching, which is where many brand recommendations come from.
 */
export const AI_CRAWLERS: { token: string; operator: string; purpose: "search" | "training" }[] = [
  { token: "OAI-SearchBot", operator: "OpenAI (ChatGPT search)", purpose: "search" },
  { token: "ChatGPT-User", operator: "OpenAI (ChatGPT browsing)", purpose: "search" },
  { token: "Claude-SearchBot", operator: "Anthropic (Claude search)", purpose: "search" },
  { token: "Claude-User", operator: "Anthropic (Claude fetching for a user)", purpose: "search" },
  { token: "PerplexityBot", operator: "Perplexity", purpose: "search" },
  { token: "Perplexity-User", operator: "Perplexity (fetching for a user)", purpose: "search" },
  { token: "bingbot", operator: "Microsoft (Bing, Copilot)", purpose: "search" },
  { token: "Applebot", operator: "Apple (Siri, Spotlight, Apple Intelligence)", purpose: "search" },
  { token: "DuckAssistBot", operator: "DuckDuckGo (DuckAssist)", purpose: "search" },
  { token: "MistralAI-User", operator: "Mistral (Le Chat)", purpose: "search" },
  { token: "GPTBot", operator: "OpenAI", purpose: "training" },
  { token: "ClaudeBot", operator: "Anthropic", purpose: "training" },
  { token: "Google-Extended", operator: "Google (Gemini training; AI Overviews follow Googlebot)", purpose: "training" },
  { token: "Applebot-Extended", operator: "Apple", purpose: "training" },
  { token: "meta-externalagent", operator: "Meta", purpose: "training" },
  { token: "Amazonbot", operator: "Amazon", purpose: "training" },
  { token: "CCBot", operator: "Common Crawl (feeds many models)", purpose: "training" },
];

/** Kept for API compatibility: every token ShipSEO knows. */
export const AI_BOTS = AI_CRAWLERS.map((c) => c.token);
const SEARCH_BOTS = AI_CRAWLERS.filter((c) => c.purpose === "search").map((c) => c.token);
const TRAINING_BOTS = AI_CRAWLERS.filter((c) => c.purpose === "training").map((c) => c.token);

/**
 * Blocked from the whole site by the rules that apply to this token: its own group, or the * group when it has none.
 * Checked on two paths so `Disallow: /` with `Allow: /$` (home page only) still counts as blocked.
 */
export function blockedSiteWide(robots: RobotsTxt, origin: string, token: string): boolean {
  if (!robots.found) return false;
  if (isFullyBlocked(robots, token)) return true;
  return !isAllowed(robots, new URL("/", origin).toString(), token) && !isAllowed(robots, new URL("/shipseo-probe-page", origin).toString(), token);
}

function snippetBlock(p: PageData): string | null {
  for (const v of [p.robotsMeta, p.googlebotMeta, p.xRobotsTag]) {
    const d = (v ?? "").toLowerCase();
    if (/\bnosnippet\b/.test(d)) return "nosnippet";
    if (/\bmax-snippet\s*:\s*0\b/.test(d)) return "max-snippet:0";
  }
  return null;
}

const LONG_PAGE_WORDS = 600;
const MAX_LISTED = 20;

export const aiChecks: Check[] = [
  {
    id: "ai.bots-blocked",
    run(ctx) {
      if (!ctx.robots.found) return [];
      const blocked = SEARCH_BOTS.filter((b) => blockedSiteWide(ctx.robots, ctx.origin, b));
      if (!blocked.length) return [];
      return [
        finding(
          "ai.bots-blocked",
          "medium",
          new URL("/robots.txt", ctx.origin).toString(),
          `robots.txt blocks ${blocked.join(", ")} from the whole site, so those AI answer engines cannot fetch or cite it`,
          {
            kind: "robots",
            recipe:
              "If being cited by AI search matters, give these agents their own group with Allow: / (or remove the Disallow: / that applies to them, including one inherited from User-agent: *). These are search and user-fetch agents, not training crawlers. This is a policy decision, confirm with the owner.",
            safe: false,
          },
          "Re-crawl: no AI search or user-fetch agent is disallowed from the whole site",
          { blocked, all: AI_BOTS.filter((b) => blockedSiteWide(ctx.robots, ctx.origin, b)) },
        ),
      ];
    },
  },
  {
    id: "ai.bots-blocked-at-edge",
    run(ctx) {
      const def = ctx.uaProbe.default;
      if (def === undefined || def !== 200) return [];
      const blocked = Object.entries(ctx.uaProbe)
        .filter(([name, status]) => name !== "default" && status !== 200)
        .map(([name, status]) => ({ name, status }));
      if (!blocked.length) return [];
      return [
        finding(
          "ai.bots-blocked-at-edge",
          "medium",
          ctx.origin + "/",
          `Home page returns 200 to a browser but ${blocked.map((b) => `${b.status || "no response"} to ${b.name}`).join(", ")}. robots.txt is not the whole story: a CDN or WAF rule is blocking AI crawlers.`,
          {
            kind: "robots",
            recipe:
              "Check the CDN bot settings (Cloudflare: Security > Bots > AI bots, or a WAF rule matching these user agents) and allow the crawlers you want citations from. robots.txt cannot override an edge block.",
            safe: false,
          },
          "Re-crawl: home page returns 200 to every probed AI user agent",
          { blocked, default: def },
        ),
      ];
    },
  },
  {
    id: "ai.training-bots-blocked",
    run(ctx) {
      if (!ctx.robots.found) return [];
      const blocked = TRAINING_BOTS.filter((b) => blockedSiteWide(ctx.robots, ctx.origin, b));
      if (!blocked.length) return [];
      return [
        finding(
          "ai.training-bots-blocked",
          "low",
          new URL("/robots.txt", ctx.origin).toString(),
          `robots.txt blocks the training crawlers ${blocked.join(", ")}. That is a fair choice, but models trained without the site are less likely to name it when they answer from memory.`,
          {
            kind: "robots",
            recipe:
              "Decide with the owner. To be recommended by assistants that answer without searching, allow the training crawlers of the assistants that matter (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended). Keep blocks you want for licensing or load reasons.",
            safe: false,
          },
          "Re-crawl: the training crawlers the owner chose to allow are not disallowed",
          { blocked },
        ),
      ];
    },
  },
  {
    id: "ai.pages-blocked-for-ai",
    run(ctx) {
      if (!ctx.robots.found) return [];
      const out = [];
      const siteWide = new Set(SEARCH_BOTS.filter((b) => blockedSiteWide(ctx.robots, ctx.origin, b)));
      const pages = indexablePages(ctx).filter((p) => isAllowed(ctx.robots, p.url, "googlebot"));
      const byBot: Record<string, string[]> = {};
      for (const bot of SEARCH_BOTS) {
        if (siteWide.has(bot)) continue;
        const hit = pages.filter((p) => !isAllowed(ctx.robots, p.url, bot)).map((p) => p.url);
        if (hit.length) byBot[bot] = hit;
      }
      const bots = Object.keys(byBot);
      if (!bots.length) return [];
      const urls = [...new Set(Object.values(byBot).flat())];
      out.push(
        finding(
          "ai.pages-blocked-for-ai",
          "medium",
          new URL("/robots.txt", ctx.origin).toString(),
          `${urls.length} indexable page${urls.length === 1 ? "" : "s"} Google may crawl ${urls.length === 1 ? "is" : "are"} disallowed for ${bots.join(", ")}, for example ${urls[0]}`,
          {
            kind: "robots",
            recipe:
              "Compare the AI agent groups in robots.txt with the Googlebot rules. A group for a named agent replaces the * group entirely, so copy across only the Disallow lines you meant (admin, cart, search) and drop the rest.",
            safe: false,
          },
          "Re-crawl: every indexable page Googlebot may fetch is also allowed for the AI search agents",
          { byBot: Object.fromEntries(Object.entries(byBot).map(([k, v]) => [k, v.slice(0, MAX_LISTED)])), pages: urls.length },
        ),
      );
      return out;
    },
  },
  {
    id: "ai.snippet-blocked",
    run(ctx) {
      return indexablePages(ctx)
        .map((p) => ({ p, d: snippetBlock(p) }))
        .filter((x): x is { p: PageData; d: string } => x.d !== null)
        .map(({ p, d }) =>
          pageFinding(
            p,
            "ai.snippet-blocked",
            isHome(p.url, ctx.origin) ? "high" : "medium",
            `Page carries ${d}: Google will not quote it in AI Overviews or AI Mode, and shows no text snippet in results`,
            {
              kind: "metadata",
              recipe:
                "Remove nosnippet or max-snippet:0 from the robots meta tag or X-Robots-Tag header, unless the owner wants the page kept out of AI answers. To hide one passage only, wrap it in an element with data-nosnippet.",
              safe: false,
            },
            "Re-crawl: no nosnippet or max-snippet:0 on the page",
            { directive: d, robotsMeta: p.robotsMeta, googlebotMeta: p.googlebotMeta ?? null, xRobotsTag: p.xRobotsTag },
          ),
        );
    },
  },
  {
    id: "ai.content-unstructured",
    run(ctx) {
      return indexablePages(ctx)
        .filter((p) => p.wordCount >= LONG_PAGE_WORDS && (p.subheadings ?? 0) < 2)
        .map((p) =>
          pageFinding(
            p,
            "ai.content-unstructured",
            "low",
            `${p.wordCount} words under ${p.subheadings ?? 0} subheading${p.subheadings === 1 ? "" : "s"} (h2 or h3): answer engines quote self-contained sections, and a wall of text has none to lift`,
            {
              kind: "content",
              recipe:
                "Break the page into sections with h2 or h3 headings that name the question each section answers, and open each section with a one or two sentence direct answer before the detail. Do not change the meaning of the copy.",
              safe: false,
            },
            "Re-crawl: at least two h2 or h3 headings on the page",
            { wordCount: p.wordCount, subheadings: p.subheadings ?? 0 },
          ),
        );
    },
  },
  {
    id: "ai.llms-txt-missing",
    run(ctx) {
      if (ctx.llmsTxt.found) return [];
      return [
        finding(
          "ai.llms-txt-missing",
          "low",
          new URL("/llms.txt", ctx.origin).toString(),
          `No /llms.txt (${ctx.llmsTxt.status || "no response"}${ctx.llmsTxt.status === 200 ? ", returned HTML not text" : ""})`,
          {
            kind: "content",
            recipe:
              "Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.",
            safe: true,
          },
          "Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page",
        ),
      ];
    },
  },
  {
    id: "ai.llms-txt-thin",
    run(ctx) {
      const l = ctx.llmsTxt;
      if (!l.found || (l.startsWithH1 && l.linkCount >= 1)) return [];
      const problems = [!l.startsWithH1 ? "does not start with an H1" : null, l.linkCount < 1 ? "links no pages" : null].filter(Boolean);
      return [
        finding(
          "ai.llms-txt-thin",
          "low",
          l.url ?? new URL("/llms.txt", ctx.origin).toString(),
          `${l.url ? new URL(l.url).pathname : "/llms.txt"} exists (${l.bytes} bytes) but ${problems.join(" and ")}`,
          {
            kind: "content",
            recipe: "Follow the llms.txt shape: `# Site name`, a one-line summary, then `## Section` headings with `- [Title](url): description` lines for the pages that matter.",
            safe: true,
          },
          "Re-crawl: /llms.txt starts with an H1 and links at least one page",
          { startsWithH1: l.startsWithH1, linkCount: l.linkCount },
        ),
      ];
    },
  },
];
