#!/usr/bin/env node
// `npm audit --audit-level=moderate`, except for the advisories listed in .github/audit-allowlist.json.
// Any other advisory at moderate or above still fails, and so does an allowed advisory on a package it
// was not allowed for. The allowlist says why each entry is there and when it must come out.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const LEVELS = ["info", "low", "moderate", "high", "critical"];

/** Advisories at or above `level` that the allowlist does not cover. Pure, for tests. */
export function blockingAdvisories(report, allow, level = "moderate") {
  const allowed = new Set((allow.advisories ?? []).map((a) => `${a.package} ${a.id}`));
  const min = LEVELS.indexOf(level);
  const out = [];
  for (const [pkg, v] of Object.entries(report.vulnerabilities ?? {})) {
    for (const via of v.via ?? []) {
      if (typeof via === "string") continue; // a dependency path; its own advisories are checked under its own name
      const id = String(via.url ?? "").split("/").pop();
      if (LEVELS.indexOf(via.severity) < min) continue;
      if (allowed.has(`${via.name ?? pkg} ${id}`)) continue;
      out.push({ package: via.name ?? pkg, id, severity: via.severity, title: via.title, url: via.url });
    }
  }
  return out;
}

function run() {
  let raw;
  try {
    raw = execFileSync("npm", ["audit", "--json"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  } catch (e) {
    raw = e.stdout; // npm audit exits non-zero whenever it finds anything
  }
  const report = JSON.parse(raw);
  if (report.error) throw new Error(`npm audit failed: ${JSON.stringify(report.error)}`);
  const allow = JSON.parse(readFileSync(new URL("../.github/audit-allowlist.json", import.meta.url), "utf8"));
  const blocking = blockingAdvisories(report, allow);
  const skipped = (allow.advisories ?? []).map((a) => `${a.package} ${a.id}`);
  if (skipped.length) console.log(`Allowed for now (see .github/audit-allowlist.json): ${skipped.join(", ")}`);
  if (blocking.length) {
    for (const b of blocking) console.error(`${b.severity}: ${b.package} ${b.id} ${b.title ?? ""} ${b.url ?? ""}`);
    console.error(`\n${blocking.length} advisor${blocking.length === 1 ? "y" : "ies"} at moderate or above.`);
    process.exit(1);
  }
  console.log("npm audit: nothing at moderate or above outside the allowlist.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) run();
