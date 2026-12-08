import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const variantCart = /\/cart\/\d{8,}/;

function hasUnexpectedDiscount(source) {
  const key = ["disc", "ount="].join("");
  let from = 0;
  while (from < source.length) {
    const at = source.indexOf(key, from);
    if (at < 0) return false;
    const value = source.slice(at + key.length).split(/[\s&"'`]/)[0] ?? "";
    if (value !== "CODE") return true;
    from = at + key.length;
  }
  return false;
}

function walk(directory) {
  if (!existsSync(directory)) return [];
  const files = [];
  for (const entry of readdirSync(directory)) {
    const full = path.join(directory, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

if (!existsSync(".next/static")) {
  console.error("No production build found. Run pnpm build first.");
  process.exit(1);
}

const files = [
  ...walk(".next/static"),
  ...walk(".next/server/app").filter((file) => !file.includes(`${path.sep}api${path.sep}`)),
];

const hits = [];
for (const file of files) {
  if (statSync(file).size > 8_000_000) continue;
  const source = readFileSync(file).toString("utf8");
  if (variantCart.test(source) || hasUnexpectedDiscount(source)) {
    hits.push(file);
  }
}

if (hits.length > 0) {
  console.error(hits.join("\n"));
  process.exit(1);
}

console.log(`No checkout links in ${files.length} client and page files`);
