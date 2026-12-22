// The initial JavaScript budget (frontend-standard, performance): the scripts and preloads that `dist/index.html`
// loads before the first screen, gzipped together, must stay at or under 250 KB. Run after `vite build`
// (`npm run build` does it); a route split into a lazy chunk does not count, it loads on navigation.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";

const BUDGET_BYTES = 250 * 1024;
const dist = resolve(process.cwd(), "dist");
const html = readFileSync(resolve(dist, "index.html"), "utf8");

const files = [
  ...html.matchAll(
    /<(?:script|link)\b[^>]*?\bhref=["']([^"']+)["'][^>]*>|<script\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>/g,
  ),
]
  .map((match) => ({ tag: match[0], path: match[1] ?? match[2] ?? "" }))
  .filter(
    ({ tag, path }) => path.endsWith(".js") && (/\bmodulepreload\b/.test(tag) || /<script\b/.test(tag)),
  );

if (files.length === 0) {
  console.error("bundle budget: no initial script found in dist/index.html");
  process.exit(1);
}

let total = 0;
for (const { path } of files) {
  const size = gzipSync(readFileSync(resolve(dist, path.replace(/^\//, ""))), { level: 9 }).length;
  total += size;
  console.log(`  ${(size / 1024).toFixed(1).padStart(7)} KB gzip  ${path}`);
}
const totalKb = (total / 1024).toFixed(1);
if (total > BUDGET_BYTES) {
  console.error(`bundle budget: initial JS is ${totalKb} KB gzip, over the 250 KB budget`);
  process.exit(1);
}
console.log(`bundle budget: initial JS ${totalKb} KB gzip, within the 250 KB budget`);
