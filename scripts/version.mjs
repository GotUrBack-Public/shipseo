#!/usr/bin/env node
// One place to change the version. Usage:
//   node scripts/version.mjs 1.0.1   set every copy of the version, and turn "## Unreleased" in CHANGELOG.md into "## 1.0.1"
//   node scripts/version.mjs --check  exit 1 if any copy disagrees with package.json (CI runs this through the tests)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const V = "(\\d+\\.\\d+\\.\\d+)";

/** Every copy of the version outside package.json: file, and patterns whose first group is the version. */
export const LOCATIONS = [
  ["src/version.ts", [`VERSION = "${V}"`]],
  [".claude-plugin/plugin.json", [`"version": "${V}"`]],
  ...readdirSync(join(root, "skills")).map((s) => [`skills/${s}/SKILL.md`, [`version: "${V}"`]]),
  [".github/ISSUE_TEMPLATE/bug_report.yml", [`placeholder: "${V}"`]],
  [".github/ISSUE_TEMPLATE/false_positive.yml", [`placeholder: "${V}"`]],
  ["site/index.html", [`"softwareVersion": "${V}"`, `licence, v${V}\\. Made in Leeds`]],
  ["site/guide/index.html", [`<span class="tag">v${V}</span>`, `licence, v${V}\\. Made in Leeds`]],
  ["site/security/index.html", [`<span class="tag">v${V}</span>`, `licence, v${V}\\. Made in Leeds`]],
  ["site/requests/index.html", [`<span class="tag">v${V}</span>`, `licence, v${V}\\. Made in Leeds`]],
  ["site/check/index.html", [`<span class="tag">v${V}</span>`, `ShipSEO/${V}; web checker`, `licence, v${V}\\. Made in Leeds`]],
];

export function packageVersion() {
  return JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
}

/** Each location and pattern with the version found there (null when the pattern is missing). */
export function found() {
  const out = [];
  for (const [file, patterns] of LOCATIONS) {
    const text = readFileSync(join(root, file), "utf8");
    for (const p of patterns) out.push({ file, pattern: p, version: text.match(new RegExp(p))?.[1] ?? null });
  }
  return out;
}

function set(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`Not a version: ${version}`);
  execFileSync("npm", ["version", version, "--no-git-tag-version", "--allow-same-version"], { cwd: root, stdio: "inherit" });
  for (const [file, patterns] of LOCATIONS) {
    const path = join(root, file);
    let text = readFileSync(path, "utf8");
    for (const p of patterns) {
      const re = new RegExp(p);
      if (!re.test(text)) throw new Error(`${file}: pattern not found: ${p}`);
      text = text.replace(re, (m, old) => m.replace(old, version));
    }
    writeFileSync(path, text);
  }
  const cl = join(root, "CHANGELOG.md");
  const log = readFileSync(cl, "utf8");
  if (log.includes("\n## Unreleased\n")) writeFileSync(cl, log.replace("\n## Unreleased\n", `\n## ${version}\n`));
  else if (!log.includes(`\n## ${version}\n`)) console.warn(`CHANGELOG.md has no "## Unreleased" or "## ${version}" section: write the notes before tagging.`);
  console.log(`Version set to ${version}. Next: open a PR, merge it, then tag v${version} on main.`);
}

const arg = process.argv[2];
if (arg === "--check") {
  const want = packageVersion();
  const bad = found().filter((f) => f.version !== want);
  for (const b of bad) console.error(`${b.file}: ${b.version ?? "missing"} (package.json is ${want})`);
  process.exit(bad.length ? 1 : 0);
} else if (arg) {
  set(arg);
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.error("Usage: node scripts/version.mjs <x.y.z> | --check");
  process.exit(1);
}
