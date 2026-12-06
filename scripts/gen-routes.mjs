// Generates the route tree for this reproduction:
//   app/w/x/y/z/page.tsx                    one static route with four segments
//   app/[a]/[b]/[c]/[d]/page.tsx            one dynamic route with four segments
//   app/[a]/[b]/[c]/[d]/page<i>/page.tsx    N more dynamic routes below it
// Usage: node scripts/gen-routes.mjs [N]   (default 32)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const count = Number(process.argv[2] ?? 32);
const page = "export default function Page() {\n  return null;\n}\n";
const dynamicRoot = join("app", "[a]", "[b]", "[c]", "[d]");

rmSync(join("app", "[a]"), { force: true, recursive: true });
mkdirSync(join("app", "w", "x", "y", "z"), { recursive: true });
writeFileSync(join("app", "w", "x", "y", "z", "page.tsx"), page);
mkdirSync(dynamicRoot, { recursive: true });
writeFileSync(join(dynamicRoot, "page.tsx"), page);
for (let i = 1; i <= count; i++) {
  const dir = join(dynamicRoot, `page${i}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "page.tsx"), page);
}
console.log(`Generated 1 static route and ${count + 1} dynamic routes.`);
