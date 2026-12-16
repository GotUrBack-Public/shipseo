import { describe, expect, it } from "vitest";
// @ts-expect-error plain ES module script without types
import { found, packageVersion } from "../scripts/version.mjs";
import { VERSION } from "../src/version.js";

describe("version", () => {
  it("every copy of the version matches package.json", () => {
    const want = packageVersion();
    expect(VERSION).toBe(want);
    const bad = (found() as { file: string; version: string | null }[]).filter((f) => f.version !== want);
    expect(bad).toEqual([]);
  });
});
