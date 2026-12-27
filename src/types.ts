export type Severity = "critical" | "high" | "medium" | "low";

export type FixKind =
  | "metadata"
  | "redirect"
  | "robots"
  | "sitemap"
  | "schema"
  | "links"
  | "content"
  | "html";

export interface Fix {
  kind: FixKind;
  recipe: string;
  /** True when applying the fix cannot make rankings worse. */
  safe: boolean;
}

export interface Finding {
  /** Stable id in the form area.problem */
  id: string;
  severity: Severity;
  url: string;
  evidence: string;
  data?: Record<string, unknown>;
  fix: Fix;
  verify: string;
  /** True when the page carries noindex. Set on page-level findings so the agent can drop them in one filter. */
  noindex?: boolean;
}

export interface JsonLdBlock {
  raw: string;
  parsed: unknown | null;
  error?: string;
}

export interface PageData {
  url: string;
  /** URL as originally requested, before any redirects */
  requestedUrl: string;
  status: number;
  redirectChain: string[];
  contentType: string;
  fetchMs: number;
  title: string | null;
  description: string | null;
  h1s: string[];
  /** Canonical resolved to an absolute URL */
  canonical: string | null;
  /** Canonical exactly as written in the HTML */
  canonicalRaw: string | null;
  robotsMeta: string | null;
  /** <meta name="googlebot"> as written, kept separately because it can add nosnippet on top of a plain robots tag */
  googlebotMeta?: string | null;
  xRobotsTag: string | null;
  lang: string | null;
  viewport: string | null;
  og: { title: string | null; description: string | null; image: string | null };
  jsonLd: JsonLdBlock[];
  internalLinks: string[];
  externalLinkCount: number;
  imagesTotal: number;
  imagesMissingAlt: string[];
  /** <img> without width+height attributes or CSS aspect-ratio: the usual cause of layout shift */
  imagesMissingDimensions: string[];
  /** <link rel="alternate" hreflang> entries, resolved to absolute URLs */
  hreflang: { lang: string; href: string }[];
  wordCount: number;
  /** Number of h2 and h3 elements: how far the text is broken into sections an answer engine can quote */
  subheadings?: number;
  /** Set when the HTML passed a nesting or element-count limit and was cut before parsing (a guard against pathological pages). */
  parseLimited?: string;
  /** <meta name="generator"> as written */
  generator: string | null;
  /** Framework or platform guess from the generator tag or HTML markers */
  framework: string | null;
  /** Website builder or CMS, for plain-English fix steps. Absent on results from ShipSEO 1.0. */
  platform?: import("./platform.js").Platform | null;
  /** WordPress SEO plugin in use (Yoast SEO, Rank Math, All in One SEO, SEOPress) */
  seoPlugin?: string | null;
  htmlBytes: number;
  /** Selling signals in the server HTML: a price in the text, and a buy, book or quote button or link */
  commerce?: { price: boolean; buy: boolean };
  /** What a local customer looks for: phone numbers and UK postcodes in the text, opening hours, a tel: link, a Google Maps link or embed */
  local?: { phones: string[]; postcodes: string[]; hours: boolean; tel: boolean; mapsLink: boolean; lorem: boolean; siteName: string | null; telPlaceholder?: boolean };
  inSitemap: boolean;
  error?: string;
}

export interface RobotsGroup {
  userAgents: string[];
  allow: string[];
  disallow: string[];
}

export interface RobotsTxt {
  found: boolean;
  status: number;
  raw: string;
  groups: RobotsGroup[];
  sitemaps: string[];
}

export interface SitemapInfo {
  found: boolean;
  urlsTried: string[];
  /** HTTP status of every sitemap URL fetched, including robots.txt declarations and index children */
  statuses: Record<string, number>;
  source: string | null;
  valid: boolean;
  error?: string;
  urls: string[];
  urlCount: number;
  /** Number of <lastmod> elements across the sitemap(s) */
  lastmodCount: number;
  /** Problems the sitemap still parses through. Absent on results from ShipSEO 1.0. */
  quality?: {
    /** <lastmod> values that are not W3C Datetime (a time without a time zone is the usual one) */
    lastmodInvalid: number;
    lastmodExamples: string[];
    /** Tags containing curly quotes, e.g. xmlns=“...”: the XML no longer parses for a strict reader */
    curlyInMarkup: number;
    /** <loc> values containing curly quotes */
    curlyInLoc: number;
    curlyExamples: string[];
    curlyFiles: string[];
  };
}

export interface OriginVariant {
  url: string;
  status: number;
  hops: number;
  finalUrl: string;
  error?: string;
}

export interface CrawlMeta {
  mode: "discover" | "recheck";
  max: number;
  /** True when the page budget ran out before the queue or the sitemap did */
  hitMax: boolean;
  queuedNotCrawled: number;
  sitemapTotal: number;
  sitemapSampled: number;
  linkTargets: number;
  linkTargetsChecked: number;
  linkCheckAborted?: string;
  /** Hosts the crawler was allowed to contact: the target site plus any connected providers */
  allowedHosts: string[];
  /** Requests refused by the network policy (should be 0; a sitemap pointing off-site is the usual cause) */
  refusedRequests: number;
  /** Redirects that left the site and were not followed (counted inside refusedRequests). */
  offsiteRedirects?: number;
  requestsByHost: Record<string, number>;
  /** URLs not fetched because robots.txt disallows them for ShipSEO (0 with ignoreRobots). */
  robotsSkipped?: number;
  /** Set when the wall-clock budget (timeLimitMs) ran out before the crawl finished. */
  timeLimitHit?: string;
}

export interface SiteContext {
  /** Origin of the live site, used as the identity of pages in findings */
  origin: string;
  /** Origin actually fetched (differs when --base is used to re-check a local build) */
  fetchOrigin: string;
  startedAt: string;
  robots: RobotsTxt;
  sitemap: SitemapInfo;
  llmsTxt: { found: boolean; status: number; url?: string; startsWithH1: boolean; linkCount: number; bytes: number };
  pages: PageData[];
  /** Status of every internal link target we touched, including non-page assets */
  linkStatus: Record<string, number>;
  /** Final URL for link targets that redirected */
  linkFinal: Record<string, string>;
  /** Home page status by user agent: default plus GPTBot, ClaudeBot, PerplexityBot. Empty in recheck mode. */
  uaProbe: Record<string, number>;
  /** http://, www and non-www spellings of the origin and where they land. Empty in recheck mode. */
  originVariants: OriginVariant[];
  crawl: CrawlMeta;
  /** Threshold profile the checks ran with */
  profile: Profile;
}

export interface DeepSummary {
  provider: string;
  ran: boolean;
  requests: number;
  usdSpent: number;
  usdEstimated: number;
  findings: number;
  notes: string[];
}

export interface CrawlResult {
  shipseo: string;
  context: SiteContext;
  findings: Finding[];
  /** Deep providers that ran (or were estimated) after the crawl. Absent when none are connected. */
  deep?: { budgetUsd: number; providers: DeepSummary[]; data: Record<string, unknown> };
  summary: {
    pages: number;
    findings: number;
    bySeverity: Record<Severity, number>;
    safeFixes: number;
    durationMs: number;
    /** Set when the crawl was cut short or sampled, so a partial crawl is never reported as complete */
    partial?: string;
  };
}

export interface CrawlOptions {
  url: string;
  max?: number;
  concurrency?: number;
  base?: string;
  urls?: string[];
  userAgent?: string;
  timeoutMs?: number;
  /** Pause between requests in ms. Forces concurrency 1. For sites that rate-limit. */
  delayMs?: number;
  /** Per-URL verbose output */
  log?: (msg: string) => void;
  /** One line per phase. Shown even in quiet mode so a slow run is diagnosable. */
  progress?: (msg: string) => void;
  /** Network allowlist. Defaults to the target site only. Connectors add their provider hosts. */
  policy?: import("./network.js").NetworkPolicy;
  /** Deep mode: run connected providers after the crawl. Default true when any are connected. */
  deep?: boolean;
  /** Total USD paid providers may spend in this run. Default 1.00. */
  budgetUsd?: number;
  /** Estimate provider cost without calling them */
  estimateOnly?: boolean;
  env?: NodeJS.ProcessEnv;
  cache?: import("./providers/types.js").ProviderCache;
  /** Site profile that tunes thresholds: "news" allows headline-length titles (up to 110 characters). */
  profile?: "default" | "news";
  /** Fetch pages robots.txt disallows. For owners checking their own site. Default false. */
  ignoreRobots?: boolean;
  /**
   * Refuse the whole check when robots.txt disallows the start URL for ShipSEO (its own group, or * when it has none).
   * For a public service checking sites on a stranger's behalf. Throws RobotsOptOutError before any page is fetched.
   */
  honourRobotsOptOut?: boolean;
  /** Wall-clock budget for the whole crawl in ms. When it runs out the crawl stops and the report says it is partial. */
  timeLimitMs?: number;
  /** Most linked URLs to status-check after the crawl. Default 1000. */
  maxLinkChecks?: number;
}

export interface Check {
  id: string;
  run: (ctx: SiteContext) => Finding[];
  /** False when the site has nothing this check looks at (no products, no articles): the report then says "nothing to check", not "passed". */
  applies?: (ctx: SiteContext) => boolean;
}

export type Profile = "default" | "news";
