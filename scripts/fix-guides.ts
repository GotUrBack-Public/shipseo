// Writes site/assets/fix-guides.json from src/plain.ts so the web checker can show plain-English,
// per-platform fix steps without a server round trip. tests/everyone.test.ts fails when the file is stale.
import { writeFileSync } from "node:fs";
import { fixGuidesAsset } from "../src/plain.js";

const out = new URL("../site/assets/fix-guides.json", import.meta.url);
writeFileSync(out, JSON.stringify(fixGuidesAsset()) + "\n");
console.log(`wrote ${out.pathname}`);
