import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isInternalAddress, redactKnownKeys } from "../src/index.js";
import { InputError, normaliseTarget } from "../web/server.js";

/**
 * Property-based (fuzz) tests for the security boundaries: the internal-address guard, the web checker's input
 * check, and key scrubbing. fast-check generates thousands of inputs per run and shrinks any failure to the
 * smallest input that breaks the rule.
 */

const octet = fc.integer({ min: 0, max: 255 });
const ipv4 = (a: fc.Arbitrary<number>, b: fc.Arbitrary<number>) => fc.tuple(a, b, octet, octet).map((p) => p.join("."));

describe("internal-address guard (property)", () => {
  const internal = fc.oneof(
    ipv4(fc.constant(10), octet),
    ipv4(fc.constant(127), octet),
    ipv4(fc.constant(169), fc.constant(254)),
    ipv4(fc.constant(192), fc.constant(168)),
    ipv4(fc.constant(172), fc.integer({ min: 16, max: 31 })),
    ipv4(fc.constant(100), fc.integer({ min: 64, max: 127 })),
    ipv4(fc.constant(0), octet),
  );

  it("refuses every loopback, private, link-local and carrier-grade NAT IPv4 address", () => {
    fc.assert(fc.property(internal, (a) => isInternalAddress(a)), { numRuns: 5000 });
  });

  it("refuses the same addresses wrapped as IPv4-mapped IPv6", () => {
    fc.assert(fc.property(internal, (a) => isInternalAddress(`::ffff:${a}`)), { numRuns: 2000 });
  });

  it("refuses every unique-local and link-local IPv6 address", () => {
    const hex = fc.integer({ min: 0, max: 0xffff }).map((n) => n.toString(16));
    const ula = fc.tuple(fc.integer({ min: 0xfc00, max: 0xfdff }), hex, hex).map(([a, b, c]) => `${a.toString(16)}:${b}::${c}`);
    const ll = fc.tuple(fc.integer({ min: 0xfe80, max: 0xfebf }), hex).map(([a, b]) => `${a.toString(16)}::${b}`);
    fc.assert(fc.property(fc.oneof(ula, ll), (a) => isInternalAddress(a)), { numRuns: 2000 });
  });
});

describe("web checker input (property)", () => {
  it("either refuses an input with a friendly error or returns a public http(s) URL on a standard port", () => {
    const input = fc.oneof(
      fc.string({ maxLength: 300 }),
      fc.webUrl({ withQueryParameters: true, withFragments: true }),
      fc.tuple(fc.constantFrom("http://", "https://", "ftp://", "file://", "javascript:", "", "//"), fc.string({ maxLength: 80 })).map(([a, b]) => a + b),
      ipv4(octet, octet),
    );
    fc.assert(
      fc.property(input, (raw) => {
        let r: ReturnType<typeof normaliseTarget>;
        try {
          r = normaliseTarget(raw);
        } catch (e) {
          expect(e).toBeInstanceOf(InputError);
          return;
        }
        const u = new URL(r.url);
        expect(["http:", "https:"]).toContain(u.protocol);
        expect(u.port).toBe("");
        expect(u.username + u.password).toBe("");
        expect(u.hash).toBe("");
        expect(u.hostname).toContain(".");
        expect(isInternalAddress(u.hostname.replace(/^\[|\]$/g, ""))).toBe(false);
        expect(/^[\d.]+$/.test(u.hostname) || u.hostname.startsWith("[")).toBe(false);
      }),
      { numRuns: 5000 },
    );
  });
});

describe("key scrubbing (property)", () => {
  it("never lets a provider key from the environment through, wherever it sits in the text", () => {
    const key = fc.stringMatching(/^[A-Za-z0-9]{16,40}$/);
    fc.assert(
      fc.property(key, fc.string({ maxLength: 200 }), fc.string({ maxLength: 200 }), fc.nat({ max: 3 }), (k, before, after, repeats) => {
        const text = before + (k + after).repeat(repeats + 1);
        const out = redactKnownKeys(text, { SHIPSEO_CRUX_KEY: k });
        expect(out.includes(k)).toBe(false);
      }),
      { numRuns: 3000 },
    );
  });
});
