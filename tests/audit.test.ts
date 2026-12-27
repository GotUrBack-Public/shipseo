import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs script with no types
import { blockingAdvisories } from "../scripts/audit.mjs";
import allow from "../.github/audit-allowlist.json" with { type: "json" };

const adv = (name: string, id: string, severity: string) => ({ name, severity, url: `https://github.com/advisories/${id}`, title: "x" });

describe("audit allowlist", () => {
  it("lets only the listed domutils advisories through", () => {
    const report = {
      vulnerabilities: {
        domutils: { via: [adv("domutils", "GHSA-42h4-gpjh-8xhf", "high"), adv("domutils", "GHSA-qx47-vpjg-465w", "moderate")] },
        cheerio: { via: ["domutils", "htmlparser2"] },
      },
    };
    expect(blockingAdvisories(report, allow)).toEqual([]);
  });

  it("still fails on any other advisory at moderate or above", () => {
    const report = {
      vulnerabilities: {
        domutils: { via: [adv("domutils", "GHSA-42h4-gpjh-8xhf", "high"), adv("domutils", "GHSA-zzzz-zzzz-zzzz", "moderate")] },
        parse5: { via: [adv("parse5", "GHSA-wp8c-jm64-5g84", "high")] },
        tiny: { via: [adv("tiny", "GHSA-aaaa-aaaa-aaaa", "low")] },
      },
    };
    expect(blockingAdvisories(report, allow).map((b: { id: string }) => b.id)).toEqual(["GHSA-zzzz-zzzz-zzzz", "GHSA-wp8c-jm64-5g84"]);
  });

  it("does not allow a listed advisory id on another package", () => {
    const report = { vulnerabilities: { other: { via: [adv("other", "GHSA-42h4-gpjh-8xhf", "high")] } } };
    expect(blockingAdvisories(report, allow)).toHaveLength(1);
  });

  it("says why each entry is there and when it comes out", () => {
    expect(allow.why).toMatch(/html-limits/);
    expect(allow.remove_when).toMatch(/cheerio/);
  });
});
