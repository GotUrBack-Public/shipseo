import type { Check, Finding, SiteContext } from "../types.js";
import { aiChecks } from "./ai.js";
import { canonicalChecks } from "./canonical.js";
import { htmlChecks } from "./html.js";
import { hreflangChecks } from "./hreflang.js";
import { httpChecks } from "./http.js";
import { indexingChecks } from "./indexing.js";
import { linkChecks } from "./links.js";
import { localChecks } from "./local.js";
import { metaChecks } from "./meta.js";
import { schemaChecks } from "./schema.js";

export const allChecks: Check[] = [
  ...httpChecks,
  ...localChecks,
  ...metaChecks,
  ...canonicalChecks,
  ...indexingChecks,
  ...linkChecks,
  ...schemaChecks,
  ...htmlChecks,
  ...hreflangChecks,
  ...aiChecks,
];

const ORDER = { critical: 0, high: 1, medium: 2, low: 3 } as const;

export function runChecks(ctx: SiteContext, checks: Check[] = allChecks): Finding[] {
  const findings: Finding[] = [];
  for (const c of checks) {
    try {
      findings.push(...c.run(ctx));
    } catch (e) {
      findings.push({
        id: "shipseo.check-error",
        severity: "low",
        url: ctx.origin,
        evidence: `Check ${c.id} threw: ${(e as Error).message}`,
        fix: { kind: "html", recipe: "Report this at the ShipSEO repo with the URL.", safe: true },
        verify: "n/a",
      });
    }
  }
  return findings.sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.id.localeCompare(b.id) || a.url.localeCompare(b.url));
}
