import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { VERSION } from "./version.js";

/**
 * `.shipseo.json`: per-repo defaults so `shipseo check` needs no flags once a repo is set up.
 * Every key is optional. Flags on the command line always win.
 */
export interface ShipseoConfig {
  url?: string;
  out?: string;
  max?: number;
  concurrency?: number;
  delay?: number;
  profile?: "default" | "news";
  budget?: number;
  /** Search Console Performance export to join to every check (zip, folder or CSV). */
  gsc?: string;
  /** Watch mode: fail the job on new findings at or above this severity. */
  failOn?: "critical" | "high" | "none";
  /** Fetch pages robots.txt disallows (your own site only). */
  ignoreRobots?: boolean;
  /** Let links, redirects and sitemaps reach private addresses (intranet sites). */
  allowPrivate?: boolean;
}

export const CONFIG_FILE = ".shipseo.json";
export const WORKFLOW_FILE = join(".github", "workflows", "shipseo.yml");

const KEYS: (keyof ShipseoConfig)[] = ["url", "out", "max", "concurrency", "delay", "profile", "budget", "failOn", "gsc", "ignoreRobots", "allowPrivate"];

/** Read `.shipseo.json` from a directory. Missing file: empty config. Unknown keys are ignored, bad types throw. */
export function loadConfig(dir: string): ShipseoConfig {
  const path = join(dir, CONFIG_FILE);
  if (!existsSync(path)) return {};
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new Error(`${CONFIG_FILE} is not valid JSON: ${(e as Error).message}`);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`${CONFIG_FILE} must be a JSON object`);
  const obj = raw as Record<string, unknown>;
  const cfg: ShipseoConfig = {};
  for (const k of KEYS) {
    const v = obj[k];
    if (v === undefined) continue;
    if (k === "url" || k === "out" || k === "gsc") {
      if (typeof v !== "string") throw new Error(`${CONFIG_FILE}: ${k} must be a string`);
      cfg[k] = v;
    } else if (k === "ignoreRobots" || k === "allowPrivate") {
      if (typeof v !== "boolean") throw new Error(`${CONFIG_FILE}: ${k} must be true or false`);
      cfg[k] = v;
    } else if (k === "profile") {
      if (v !== "default" && v !== "news") throw new Error(`${CONFIG_FILE}: profile must be "default" or "news"`);
      cfg.profile = v;
    } else if (k === "failOn") {
      if (v !== "critical" && v !== "high" && v !== "none") throw new Error(`${CONFIG_FILE}: failOn must be "critical", "high" or "none"`);
      cfg.failOn = v;
    } else {
      if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${CONFIG_FILE}: ${k} must be a number`);
      cfg[k] = v;
    }
  }
  return cfg;
}

/** The Watch workflow with the site's values filled in. */
export function renderWorkflow(cfg: ShipseoConfig): string {
  const url = cfg.url ?? "https://your-site.com";
  const failOn = cfg.failOn ?? "critical";
  // JSON strings are valid YAML scalars, so a URL with "#" or ": " in it cannot break the file.
  const withLines = [`          url: ${JSON.stringify(url)}`, `          fail-on: ${failOn}`];
  if (cfg.max !== undefined) withLines.push(`          max: "${cfg.max}"`);
  return `name: ShipSEO
on:
  pull_request:
  push:
    branches: [main]
jobs:
  seo:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      # Pinned to this release. Use @v1 instead to follow every 1.x release.
      - uses: nate-dawg-519/shipseo@v${VERSION}
        with:
${withLines.join("\n")}
`;
}

export interface InitOptions {
  dir: string;
  url?: string;
  profile?: "default" | "news";
  failOn?: "critical" | "high" | "none";
  max?: number;
  /** Skip the GitHub workflow. */
  workflow?: boolean;
  /** Overwrite files that already exist. */
  force?: boolean;
}

export interface InitResult {
  written: string[];
  skipped: string[];
  config: ShipseoConfig;
}

/**
 * `shipseo init`: write `.shipseo.json` and the Watch workflow into a repo.
 * Existing files are left alone unless `force`; the result says which.
 */
export function init(opts: InitOptions): InitResult {
  const existing = opts.force ? {} : loadConfig(opts.dir);
  const config: ShipseoConfig = {
    ...existing,
    ...(opts.url ? { url: normaliseUrl(opts.url) } : {}),
    ...(opts.profile ? { profile: opts.profile } : {}),
    ...(opts.failOn ? { failOn: opts.failOn } : {}),
    ...(opts.max !== undefined ? { max: opts.max } : {}),
  };
  if (config.failOn === undefined) config.failOn = "critical";
  if (config.max === undefined) config.max = 500;

  const written: string[] = [];
  const skipped: string[] = [];
  const write = (rel: string, body: string) => {
    const path = join(opts.dir, rel);
    if (existsSync(path) && !opts.force) {
      skipped.push(rel);
      return;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body);
    written.push(rel);
  };

  write(CONFIG_FILE, JSON.stringify(config, null, 2) + "\n");
  if (opts.workflow !== false) write(WORKFLOW_FILE, renderWorkflow(config));
  return { written, skipped, config };
}

function normaliseUrl(u: string): string {
  const withScheme = u.startsWith("http") ? u : `https://${u}`;
  const parsed = new URL(withScheme);
  return parsed.origin + (parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/$/, ""));
}
